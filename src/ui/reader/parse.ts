/** Text and XML from untrusted files. Uses the browser's own parsers, which never run scripts or load anything here. */
import { ImportError } from './errors';

export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  const start = new TextDecoder('windows-1252').decode(bytes.subarray(0, 1024));
  const named = /(?:encoding|charset)\s*=\s*["']?([\w-]+)/i.exec(start)?.[1];
  try {
    return new TextDecoder(named ?? 'utf-8').decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

/** Own entity definitions can make a small file grow without end, and no learning file needs them. */
const hasEntities = (text: string) => /<!ENTITY/i.test(text);

export function parseXml(text: string): Document {
  if (hasEntities(text)) throw new ImportError('damaged', 'entity definitions');
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new ImportError('damaged', 'not valid XML');
  return doc;
}

/** Strict first, because EPUB pages may contain <a id="x"/>, which HTML rules read wrongly. */
export function parsePage(text: string): Document {
  if (/^\s*(?:<\?xml|<!DOCTYPE[^>]*XHTML|<html[^>]*xmlns)/i.test(text) && !hasEntities(text)) {
    const doc = new DOMParser().parseFromString(text, 'application/xhtml+xml');
    if (!doc.getElementsByTagName('parsererror').length && doc.body) return doc;
  }
  return new DOMParser().parseFromString(text, 'text/html');
}

/** Elements by local name, whatever prefix the file uses. */
export const all = (root: Document | Element, name: string): Element[] => [...root.getElementsByTagNameNS('*', name)];
export const childrenOf = (e: Element, name: string): Element[] => [...e.children].filter((c) => c.localName === name);

/** One line of plain text, cut to a sensible length. */
export function line(value: string | null | undefined, max = 300): string | undefined {
  const text = value?.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim();
  if (!text) return undefined;
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export const webAddress = (value: string | null | undefined): string | undefined => {
  const text = value?.trim();
  if (!text || !/^https?:\/\//i.test(text)) return undefined;
  try {
    return new URL(text).href;
  } catch {
    return undefined;
  }
};
const LICENCE = /https?:\/\/(?:www\.)?creativecommons\.org\/(?:licenses|publicdomain)\/[\w./-]+/i;
export const licenceIn = (text: string | null | undefined): string | undefined => webAddress(LICENCE.exec(text ?? '')?.[0]);
