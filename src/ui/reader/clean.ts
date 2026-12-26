/**
 * Turns a page from an untrusted file into safe HTML. Two layers:
 *   1. `cleanPage` rewrites links and pictures so that no address from the file is left, then
 *      DOMPurify keeps only a short list of text elements.
 *   2. `cleanStored` runs DOMPurify again each time a page is shown, in case stored data was changed.
 * Nothing here can load from the network: pictures come from the file itself, and outside links become
 * "?go=<number>" links inside LifeLink, which show who the member is going to first.
 */
import DOMPurify, { type Config } from 'dompurify';
import type { Omitted, Page } from './library';
import { webAddress } from './parse';

const CONFIG: Config = {
  ALLOWED_TAGS: [
    'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'blockquote', 'pre', 'code',
    'kbd', 'samp', 'var', 'em', 'strong', 'b', 'i', 'u', 's', 'sub', 'sup', 'small', 'mark', 'abbr', 'cite', 'q', 'dfn',
    'del', 'ins', 'time', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'figure', 'figcaption',
    'img', 'a', 'span', 'div', 'section', 'article', 'aside', 'details', 'summary', 'ruby', 'rt', 'rp', '#text',
  ],
  ALLOWED_ATTR: ['id', 'href', 'alt', 'colspan', 'rowspan', 'scope', 'lang', 'dir', 'start', 'reversed', 'data-picture'],
  // Checked by the rule for addresses otherwise, which would remove them.
  ADD_URI_SAFE_ATTR: ['colspan', 'rowspan', 'scope', 'lang', 'dir', 'start', 'reversed', 'data-picture'],
  ALLOW_DATA_ATTR: false,
  ALLOW_ARIA_ATTR: false,
  ALLOWED_URI_REGEXP: /^#\/(?:learn\/file|create\/book)\/[\w-]+\/\d+(?:\?(?:at=p-[\w-]+|go=\d+))?$/,
  // Contents of these are dropped, not kept as loose text.
  ADD_FORBID_CONTENTS: ['object', 'select', 'textarea', 'button'],
  SANITIZE_DOM: true,
};

export const cleanStored = (html: string): string => DOMPurify.sanitize(html, CONFIG);

export interface PageContext {
  book: string;
  /** The library's address, such as "/learn/file". */
  base: string;
  /** Finds a page of this file by its full path inside the zip. */
  pageAt(path: string): number | undefined;
  /** Number of a picture that can be shown, or undefined. */
  pictureAt(path: string): Promise<number | undefined>;
  omitted: Omitted;
  /** Shown before the page heading of the app, so an identical first heading is not said twice. */
  title: string;
}

/** Ids get a prefix, so that a file cannot take the name of something in LifeLink. */
export const anchorId = (id: string): string => `p-${id.replace(/[^\w-]/g, '_')}`;

/** Joins a relative address to the folder of the page it is on. Undefined when it leaves the file. */
export function resolvePath(from: string, href: string): { path: string; hash: string } | undefined {
  if (/^[a-z][a-z\d+.-]*:|^\/\//i.test(href)) return undefined;
  const [beforeHash = '', hash = ''] = href.split('#', 2);
  let path = beforeHash.split('?', 1)[0]!;
  try {
    path = decodeURIComponent(path);
  } catch {
    /* keep it as written */
  }
  if (!path) return { path: from, hash };
  const parts = path.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const part of path.split('/')) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return { path: parts.join('/'), hash };
}

const MEDIA = 'video, audio, iframe, object, embed, canvas, applet, frame, svg';
const FORMS = 'form, input, button, select, textarea';

export async function cleanPage(source: Document, from: string, context: PageContext): Promise<Page> {
  // A document that never runs scripts or loads pictures. XHTML elements become ordinary HTML ones here.
  const doc = document.implementation.createHTMLDocument('');
  const body = doc.body;
  for (const child of [...(source.body?.childNodes ?? [])]) body.append(doc.importNode(child, true));
  const links: string[] = [];
  const page = (n: number, query = '') => `#${context.base}/${context.book}/${n + 1}${query}`;

  for (const e of body.querySelectorAll('script, style, noscript, template, link, meta, base, head, title')) e.remove();
  for (const e of body.querySelectorAll('math')) {
    context.omitted.formulas++;
    e.replaceWith(e.getAttribute('alttext') ?? e.querySelector('annotation')?.textContent ?? '[…]');
  }
  for (const e of body.querySelectorAll(MEDIA)) {
    if (!body.contains(e)) continue; // Inside one that was already taken out.
    // An SVG is often only a frame around one ordinary picture, as on covers.
    const inner = e.localName === 'svg' ? e.querySelectorAll('image') : [];
    const href = inner.length === 1 ? (inner[0]!.getAttribute('href') ?? inner[0]!.getAttribute('xlink:href')) : null;
    if (href) {
      const img = doc.createElement('img');
      img.setAttribute('data-from', href);
      img.alt = e.querySelector('title')?.textContent ?? '';
      e.replaceWith(img);
    } else {
      if (e.localName === 'svg') context.omitted.pictures++;
      else context.omitted.media++;
      e.remove();
    }
  }
  const forms = body.querySelectorAll(FORMS);
  if (forms.length) context.omitted.forms++;
  for (const e of forms) if (e.localName !== 'form') e.remove();

  for (const img of body.querySelectorAll('img')) {
    const src = img.getAttribute('data-from') ?? img.getAttribute('src') ?? '';
    const target = resolvePath(from, src);
    const n = target && (await context.pictureAt(target.path));
    if (n === undefined) {
      context.omitted.pictures++;
      const alt = img.getAttribute('alt')?.trim();
      img.replaceWith(alt ? `[${alt}]` : '');
      continue;
    }
    img.setAttribute('data-picture', String(n));
  }
  for (const e of body.querySelectorAll('[data-picture]:not(img)')) e.removeAttribute('data-picture');

  for (const a of body.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href')!.trim();
    a.removeAttribute('href');
    if (/^https?:\/\//i.test(href)) {
      const address = webAddress(href);
      if (address) a.setAttribute('href', page(context.pageAt(from) ?? 0, `?go=${links.push(address) - 1}`));
      continue;
    }
    const target = resolvePath(from, href);
    const n = target && context.pageAt(target.path);
    if (target && n !== undefined) a.setAttribute('href', page(n, target.hash ? `?at=${anchorId(safeDecode(target.hash))}` : ''));
  }
  // Old books mark places with <a name="...">.
  for (const a of body.querySelectorAll('a[name]:not([id])')) a.id = a.getAttribute('name')!;
  for (const e of body.querySelectorAll('[id]')) e.id = anchorId(e.id);
  for (const e of body.querySelectorAll('[lang]')) if (!/^[a-z]{2,3}(-[a-z\d]{1,8})*$/i.test(e.getAttribute('lang')!)) e.removeAttribute('lang');

  // The app's own page title is the h1, so everything moves down a level.
  const headings = [...body.querySelectorAll('h1, h2, h3, h4, h5')];
  const first = headings[0];
  if (first && squash(first.textContent) === squash(context.title) && !first.querySelector('img')) {
    headings.shift();
    const mark = doc.createElement('span');
    if (first.id) mark.id = first.id;
    first.replaceWith(mark);
  }
  const top = Math.min(...headings.map((h) => Number(h.localName[1])));
  for (const h of headings) {
    const lower = doc.createElement(`h${Math.min(6, Number(h.localName[1]) - top + 2)}`);
    if (h.id) lower.id = h.id;
    lower.append(...h.childNodes);
    h.replaceWith(lower);
  }

  return { html: cleanStored(body.innerHTML).trim(), links };
}

/** False for a page left with nothing but empty elements. */
export const hasContent = (html: string): boolean => /<img/.test(html) || html.replace(/<[^>]*>|&nbsp;/g, '').trim() !== '';

const squash = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
