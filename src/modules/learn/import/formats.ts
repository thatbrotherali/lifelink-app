/** Finds the pages, their order and the file's own details in each supported kind of file. */
import type { FileDetails, FileFormat } from '../library';
import { resolvePath } from './clean';
import { ImportError, LIMITS } from './errors';
import { all, childrenOf, licenceIn, line, parsePage, parseXml, webAddress } from './parse';
import type { Zip } from './zip';

export interface PlannedPage {
  /** Path inside the zip. */
  path: string;
  title?: string;
}
export interface Plan {
  format: FileFormat;
  details: FileDetails;
  pages: PlannedPage[];
  /** Activities that only work in the provider's own system. */
  activities: number;
}
export type ReadText = (path: string) => Promise<string>;

export async function planFile(zip: Zip, readText: ReadText): Promise<Plan> {
  if (zip.has('h5p.json')) throw new ImportError('h5p');
  if (zip.has('META-INF/container.xml')) return planEpub(zip, readText);
  if (zip.has('imsmanifest.xml')) return planCartridge(zip, readText);
  if (zip.names.some(isPage)) return planWebsite(zip, readText);
  throw new ImportError('not-supported');
}

const isPage = (name: string) => /\.x?html?$/i.test(name) && !/(^|\/)(__MACOSX|\.)/.test(name);
const text = (e: Element | undefined) => line(e?.textContent);

/* ---- EPUB 2 and 3 ---- */

async function planEpub(zip: Zip, readText: ReadText): Promise<Plan> {
  if (zip.has('META-INF/rights.xml')) throw new ImportError('locked');
  if (zip.has('META-INF/encryption.xml')) {
    const methods = all(parseXml(await readText('META-INF/encryption.xml')), 'EncryptionMethod');
    // Fonts may be scrambled in books that are otherwise open. LifeLink does not use their fonts.
    if (methods.some((m) => !/^http:\/\/(www\.idpf\.org\/2008\/embedding|ns\.adobe\.com\/pdf\/enc#RC)$/.test(m.getAttribute('Algorithm') ?? ''))) throw new ImportError('locked');
  }
  const opfPath = all(parseXml(await readText('META-INF/container.xml')), 'rootfile')[0]?.getAttribute('full-path');
  if (!opfPath || !zip.has(opfPath)) throw new ImportError('damaged', 'no package');
  const opf = parseXml(await readText(opfPath));

  const manifest = new Map<string, { path: string; type: string; properties: string }>();
  for (const item of all(opf, 'item')) {
    const path = resolvePath(opfPath, item.getAttribute('href') ?? '')?.path;
    if (path) manifest.set(item.getAttribute('id') ?? '', { path, type: item.getAttribute('media-type') ?? '', properties: item.getAttribute('properties') ?? '' });
  }
  const titles = await epubTitles(zip, readText, opf, manifest);
  const pages: PlannedPage[] = [];
  for (const ref of all(opf, 'itemref')) {
    const item = manifest.get(ref.getAttribute('idref') ?? '');
    if (item && /html/i.test(item.type) && zip.has(item.path) && !pages.some((p) => p.path === item.path))
      pages.push({ path: item.path, title: titles.get(item.path) });
  }

  const metadata = all(opf, 'metadata')[0];
  const get = (name: string) => (metadata ? all(metadata, name) : []);
  const meta = (property: string) => get('meta').find((m) => m.getAttribute('property') === property);
  const licenceLink = get('link').find((l) => /license/i.test(l.getAttribute('rel') ?? ''))?.getAttribute('href');
  return {
    format: 'epub',
    pages,
    activities: 0,
    details: {
      title: text(get('title')[0]),
      creator: line(get('creator').map((c) => c.textContent).join(', ')),
      publisher: text(get('publisher')[0]),
      language: text(get('language')[0]),
      rights: line(get('rights')[0]?.textContent, 1_500),
      licenceUrl:
        webAddress(licenceLink) ?? webAddress(meta('dcterms:license')?.textContent) ?? webAddress(meta('cc:license')?.textContent) ?? licenceIn(metadata?.textContent),
    },
  };
}

async function epubTitles(zip: Zip, readText: ReadText, opf: Document, manifest: Map<string, { path: string; type: string; properties: string }>) {
  const titles = new Map<string, string>();
  const note = (from: string, href: string | null | undefined, title: string | undefined) => {
    const path = href ? resolvePath(from, href)?.path : undefined;
    if (path && title && !titles.has(path)) titles.set(path, title);
  };
  try {
    const nav = [...manifest.values()].find((i) => i.properties.split(/\s+/).includes('nav'));
    if (nav && zip.has(nav.path)) {
      for (const a of all(parsePage(await readText(nav.path)), 'a')) note(nav.path, a.getAttribute('href'), text(a));
    }
    const ncx = manifest.get(all(opf, 'spine')[0]?.getAttribute('toc') ?? '') ?? [...manifest.values()].find((i) => i.type === 'application/x-dtbncx+xml');
    if (ncx && zip.has(ncx.path)) {
      for (const point of all(parseXml(await readText(ncx.path)), 'navPoint'))
        note(ncx.path, childrenOf(point, 'content')[0]?.getAttribute('src'), text(childrenOf(point, 'navLabel')[0]));
    }
  } catch (error) {
    // A book without a usable table of contents still reads well: titles then come from the pages.
    if (error instanceof ImportError && error.code !== 'damaged') throw error;
  }
  return titles;
}

/* ---- IMS Common Cartridge ---- */

async function planCartridge(zip: Zip, readText: ReadText): Promise<Plan> {
  const manifest = parseXml(await readText('imsmanifest.xml'));
  if (/adlcp|SCORM/i.test(new XMLSerializer().serializeToString(manifest.documentElement).slice(0, 5_000))) throw new ImportError('scorm');
  const resources = new Map(all(manifest, 'resource').map((r) => [r.getAttribute('identifier') ?? '', r]));
  const pages: PlannedPage[] = [];
  const seen = new Set<Element>();
  let activities = 0;
  const addResource = (r: Element, title?: string) => {
    if (seen.has(r)) return;
    seen.add(r);
    const href = r.getAttribute('href') ?? childrenOf(r, 'file')[0]?.getAttribute('href') ?? '';
    const path = resolvePath('', href)?.path;
    if (path && isPage(path) && zip.has(path)) pages.push({ path, title });
    else if (!/webcontent|associatedcontent/i.test(r.getAttribute('type') ?? '')) activities++;
  };
  for (const item of all(manifest, 'item')) {
    const r = resources.get(item.getAttribute('identifierref') ?? '');
    if (r) addResource(r, text(childrenOf(item, 'title')[0]));
  }
  // Pages that no menu mentions are still part of the course.
  for (const r of resources.values()) if (/webcontent/i.test(r.getAttribute('type') ?? '')) addResource(r);

  // Only the description of the whole course, not of the single parts inside it.
  const lom = childrenOf(manifest.documentElement, 'metadata')[0];
  const inLom = (name: string) => (lom ? all(lom, name)[0] : undefined);
  const rights = inLom('rights');
  return {
    format: 'cartridge',
    pages,
    activities,
    details: {
      title: text(inLom('title')),
      creator: line(/^(?:FN|ORG)[^:]*:(.+)$/im.exec(inLom('contribute')?.textContent ?? '')?.[1]),
      language: text(inLom('language')),
      rights: line(rights && (all(rights, 'description')[0] ?? rights).textContent, 1_500),
      licenceUrl: licenceIn(lom?.textContent),
    },
  };
}

/* ---- A website in a zip ---- */

async function planWebsite(zip: Zip, readText: ReadText): Promise<Plan> {
  const depth = (p: string) => p.split('/').length;
  const order = zip.names.filter(isPage).sort((a, b) => depth(a) - depth(b) || a.localeCompare(b, 'en', { numeric: true }));
  // The first page usually links to the others in reading order.
  const first = order.find((p) => /(^|\/)(index|default)\.x?html?$/i.test(p)) ?? order[0]!;
  const known = new Set(order);
  const ordered = new Set([first]);
  const doc = parsePage(await readText(first));
  for (const a of all(doc, 'a')) {
    const path = resolvePath(first, a.getAttribute('href') ?? '')?.path;
    if (path && known.has(path)) ordered.add(path);
  }
  for (const p of order) ordered.add(p);
  return {
    format: 'web',
    pages: [...ordered].slice(0, LIMITS.pages + 1).map((path) => ({ path })),
    activities: 0,
    details: { title: line(doc.title), language: line(doc.documentElement.getAttribute('lang')), ...pageDetails(doc) },
  };
}

/** Licence and author as web pages usually state them. */
export function pageDetails(doc: Document): FileDetails {
  const meta = (...names: string[]) =>
    line(all(doc, 'meta').find((m) => names.includes((m.getAttribute('name') ?? m.getAttribute('property') ?? '').toLowerCase()))?.getAttribute('content'), 1_500);
  const link = [...all(doc, 'link'), ...all(doc, 'a')].find((e) => (e.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).includes('license'));
  return {
    creator: meta('author', 'dc.creator', 'dcterms.creator'),
    publisher: meta('dc.publisher', 'dcterms.publisher'),
    rights: meta('dc.rights', 'dcterms.rights', 'copyright'),
    licenceUrl: webAddress(link?.getAttribute('href')) ?? webAddress(meta('dcterms.license', 'dc.license')),
  };
}
