/**
 * Copies the text of one openly licensed page into a LifeLink lesson, for a person to review.
 *
 *   npm run carry                 lists the pages that may be copied
 *   npm run carry -- <id>         copies one of them
 *
 * It only copies a page that is in scripts/carry-list.json AND has `approvedBy` filled in by the
 * person who read the licence. The result goes to content/carried/pending with `reviewedBy: null`;
 * it is not part of the app until somebody has checked it. See docs/LEARN_CONTENT.md.
 *
 * Options for tests: --list <file>, --out <folder>, --allow-local (http on this computer only).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { JSDOM } from 'jsdom';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/** Licences that allow a changed copy in an app run by a company. NC and ND ones need an agreement first. */
const ALLOWED = ['CC-BY-4.0', 'CC-BY-3.0', 'CC-BY-SA-4.0', 'CC0-1.0', 'PDM-1.0'];
const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT = 20_000;

class Refusal extends Error {}
const refuse = (message) => {
  throw new Refusal(message);
};

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { list: { type: 'string' }, out: { type: 'string' }, 'allow-local': { type: 'boolean' } },
  });
  const list = JSON.parse(await readFile(values.list ?? join(root, 'scripts/carry-list.json'), 'utf8'));
  const [id] = positionals;
  if (!id) {
    for (const e of list) console.log(`${e.approvedBy ? 'approved' : 'waiting '}  ${e.id}\n          ${e.url}`);
    return;
  }
  const entry = list.find((e) => e.id === id) ?? refuse(`"${id}" is not in the list. Only listed pages can be copied.`);
  if (!/^[a-z\d-]+$/.test(entry.id)) refuse('The id may only have small letters, numbers and hyphens.');
  if (!entry.approvedBy || !entry.approvedOn)
    refuse(`Nobody has approved this yet. Read ${entry.licencePage}\nand the page itself, then fill in "approvedBy" and "approvedOn" in the list.`);
  if (!ALLOWED.includes(entry.licence?.id)) refuse(`The licence ${entry.licence?.id} is not one that allows this. Allowed: ${ALLOWED.join(', ')}.`);
  if (!entry.attribution) refuse('The entry has no attribution.');

  const html = await fetchPage(new URL(entry.url), values['allow-local']);
  const lesson = toCourse(html, entry);
  const folder = resolve(values.out ?? join(root, 'src/modules/learn/content/carried/pending'));
  await mkdir(folder, { recursive: true });
  const file = join(folder, `${entry.id}.json`);
  // "wx": never overwrite a file that someone may already have corrected.
  await writeFile(file, `${JSON.stringify(lesson.course, null, 2)}\n`, { flag: 'wx' }).catch((e) =>
    e.code === 'EEXIST' ? refuse(`${file} exists already. Move or delete it first.`) : Promise.reject(e));
  console.log(`Written: ${file}`);
  console.log(`Licence stated on the page itself: ${lesson.stated.join(', ') || 'none found. Check by hand.'}`);
  if (lesson.stated.length && !lesson.stated.some((s) => sameLicence(s, entry.licence.url)))
    console.log('WARNING: this differs from the licence in the list. Do not use the copy until this is settled.');
  console.log('Next: compare it with the original, then follow "Carry a page" in docs/LEARN_CONTENT.md.');
}

async function fetchPage(url, allowLocal) {
  const local = allowLocal && ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !local) refuse('Only https addresses can be copied.');
  // Redirects are refused: the list, and the approval, are for one exact address.
  const response = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(TIMEOUT),
    headers: { accept: 'text/html', 'user-agent': 'lifelink-carry/1 (one page, run by hand)' },
  });
  if (response.status >= 300 && response.status < 400) refuse(`The page has moved to ${response.headers.get('location')}. Check it, then correct the list.`);
  if (!response.ok) refuse(`The website answered ${response.status}.`);
  if (!/^text\/html|^application\/xhtml/i.test(response.headers.get('content-type') ?? '')) refuse('That address is not a web page.');
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > MAX_BYTES) refuse('The page is too large.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

const DROP = 'script, style, noscript, template, nav, header, footer, aside, form, button, input, select, textarea, figure, picture, img, svg, math, canvas, video, audio, iframe, object, embed, dialog, table, [hidden], [aria-hidden="true"], [role="navigation"], [role="banner"], [role="contentinfo"], [role="complementary"], [role="search"]';
const clean = (s) => s.replace(/\s+/g, ' ').trim();

/** A list inside a list becomes further items, so that words do not run together. */
function itemsOf(list) {
  return [...list.querySelectorAll('li')].map((li) => {
    const own = li.cloneNode(true);
    for (const inner of own.querySelectorAll('ul, ol')) inner.remove();
    return clean(own.textContent);
  }).filter(Boolean);
}

/** Headings, paragraphs and lists as plain text. The shape is a one-lesson LifeLink course. */
export function toCourse(html, entry) {
  const { document } = new JSDOM(html).window; // Scripts do not run and nothing is loaded.
  const stated = [
    ...[...document.querySelectorAll('meta')].filter((m) => /licen[cs]e/i.test(m.name || m.getAttribute('property') || '')).map((m) => m.content),
    ...[...document.querySelectorAll('[rel~="license"]')].map((e) => e.href),
  ].filter(Boolean);
  const main = document.querySelector('main, [role="main"], article') ?? document.body;
  // The title may sit in a page header, which is dropped below.
  const title = clean(main.querySelector('h1')?.textContent ?? document.querySelector('h1')?.textContent ?? document.title);
  const tables = main.querySelectorAll('table').length;
  for (const e of main.querySelectorAll(DROP)) e.remove();

  const steps = [{ title, blocks: [] }];
  for (const e of main.querySelectorAll('h1, h2, h3, h4, p, ul, ol, blockquote')) {
    const text = clean(e.textContent);
    if (!text || e.localName === 'h1' || e.parentElement.closest('ul, ol, blockquote')) continue;
    const blocks = steps.at(-1).blocks;
    if (e.localName === 'h2') steps.push({ title: text, blocks: [] });
    else if (/^h/.test(e.localName)) blocks.push({ type: 'heading', text });
    else if (/^[uo]l$/.test(e.localName)) blocks.push({ type: 'list', ordered: e.localName === 'ol', items: itemsOf(e) });
    else blocks.push({ type: 'text', text });
  }
  const filled = steps.filter((s) => s.blocks.length > 0);
  if (!title || filled.length === 0) refuse('No headings and paragraphs were found on the page.');
  const words = JSON.stringify(filled).split(/\s+/).length;
  const today = new Date().toISOString().slice(0, 10);
  return {
    stated,
    course: {
      format: 'lifelink-course',
      version: 1,
      id: entry.id,
      title,
      summary: `Text by ${entry.provider}, copied so that it works without a connection.`,
      language: entry.language,
      level: entry.level,
      topics: entry.topics,
      keywords: '',
      outcomes: [title],
      licence: { name: entry.licence.name, url: entry.licence.url, note: `Not covered: ${entry.exclusions}` },
      attribution: entry.attribution,
      updated: today,
      origin: {
        type: 'carried',
        provider: entry.provider,
        sourceUrl: entry.url,
        dateCopied: today,
        changes: `Only text and headings were copied. Pictures, videos, links and forms were left out${tables ? `, and ${tables} table(s)` : ''}.`,
        licenceStatedOnPage: stated,
        licenceApprovedBy: entry.approvedBy,
        reviewedBy: null,
        reviewedOn: null,
      },
      lessons: [{ id: 'text', title, summary: `From ${entry.provider}`, minutes: Math.max(1, Math.round(words / 180)), steps: filled }],
      next: [],
    },
  };
}

const sameLicence = (a, b) => [a, b].map((x) => x.replace(/^https?:\/\/(www\.)?|\/(legalcode|deed[\w.]*)?\/?$/g, '')).reduce((x, y) => x === y);

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().catch((error) => {
    console.error(error instanceof Refusal ? `Not copied. ${error.message}` : error);
    process.exitCode = 1;
  });
