/** Runs scripts/carry.mjs the way a person does, against a page on this computer. */
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mayShow } from '@/modules/learn/courses';
import type { Course } from '@/modules/learn/types';

const root = resolve(__dirname, '../..');
let folder: string;
let server: Server;
let base: string;

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'carry-'));
  const page = await readFile(join(root, 'tests/fixtures/carry-page.html'));
  server = createServer((req, res) => {
    if (req.url === '/moved') res.writeHead(302, { location: '/page' }).end();
    else if (req.url === '/file') res.writeHead(200, { 'content-type': 'application/pdf' }).end('x');
    else res.writeHead(200, { 'content-type': 'text/html' }).end(page);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const entry = {
    id: 'bicycle', url: `${base}/page`, provider: 'Test site', language: 'en', level: 'beginner', topics: ['devices'],
    licence: { id: 'CC-BY-4.0', name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
    licencePage: `${base}/licence`, attribution: '© Test site, CC BY 4.0', exclusions: 'Pictures', approvedBy: 'Test Person', approvedOn: '2026-12-26',
  };
  await writeFile(join(folder, 'list.json'), JSON.stringify([
    entry,
    { ...entry, id: 'unapproved', approvedBy: null },
    { ...entry, id: 'noncommercial', licence: { ...entry.licence, id: 'CC-BY-NC-4.0' } },
    { ...entry, id: 'moved', url: `${base}/moved` },
    { ...entry, id: 'file', url: `${base}/file` },
    { ...entry, id: 'other-licence', licence: { ...entry.licence, id: 'CC-BY-SA-4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' } },
  ]));
});
afterAll(async () => {
  server.close();
  await rm(folder, { recursive: true, force: true });
});

const run = (...args: string[]) =>
  new Promise<{ code: number; text: string }>((done) =>
    execFile(process.execPath, ['scripts/carry.mjs', ...args], { cwd: root }, (error, out, err) => done({ code: error ? 1 : 0, text: out + err })));
const carry = (id: string, ...more: string[]) => run(id, '--list', join(folder, 'list.json'), '--out', join(folder, 'out'), '--allow-local', ...more);

describe('carry.mjs', () => {
  it('copies headings and text only, with its origin, and leaves it unreviewed', async () => {
    const { code, text } = await carry('bicycle');
    expect(text).toContain('Licence stated on the page itself: https://creativecommons.org/licenses/by/4.0/');
    expect(code).toBe(0);
    const raw = await readFile(join(folder, 'out/bicycle.json'), 'utf8');
    const course = JSON.parse(raw) as Course;
    expect(course.origin).toMatchObject({ type: 'carried', provider: 'Test site', sourceUrl: `${base}/page`, dateCopied: expect.stringMatching(/^\d{4}-/), reviewedBy: null });
    expect(course).toMatchObject({ title: 'Looking after a bicycle', attribution: '© Test site, CC BY 4.0', licence: { name: 'CC BY 4.0' } });
    expect(mayShow(course)).toBe(false);
    expect(course.lessons[0]!.steps).toEqual([
      { title: 'Looking after a bicycle', blocks: [{ type: 'text', text: 'A clean bicycle lasts longer. Read more' }] },
      { title: 'Every week', blocks: [{ type: 'list', ordered: false, items: ['Check the tyres', 'front', 'Test the brakes'] }, { type: 'heading', text: 'Tyres' }, { type: 'text', text: 'Press each tyre with your thumb.' }] },
      { title: 'Every month', blocks: [{ type: 'list', ordered: true, items: ['Clean the chain', 'Oil it'] }] },
    ]);
    expect(raw).not.toMatch(/logo|Site menu|Subscribe|Crown|Photo credit|track\(|<|\.jpg|\.mp4/i);
  });

  it('never overwrites an earlier copy', async () => {
    expect((await carry('bicycle')).text).toContain('exists already');
  });

  it.each([
    ['unknown', 'not in the list'],
    ['unapproved', 'Nobody has approved this yet'],
    ['noncommercial', 'not one that allows this'],
    ['moved', 'has moved'],
    ['file', 'not a web page'],
  ])('refuses: %s', async (id, reason) => {
    const { code, text } = await carry(id);
    expect(code).toBe(1);
    expect(text).toContain(reason);
    expect(await readdir(join(folder, 'out')).catch(() => [])).not.toContain(`${id}.json`);
  });

  it('warns when the page states another licence', async () => {
    expect((await carry('other-licence')).text).toContain('WARNING');
  });

  it('has a real list where every approval has a name and a date', async () => {
    const list = JSON.parse(await readFile(join(root, 'scripts/carry-list.json'), 'utf8')) as { id: string; url: string; attribution: string; approvedBy: string | null; approvedOn: string | null }[];
    for (const e of list) {
      expect(e.url).toMatch(/^https:\/\//);
      expect(e.attribution).toBeTruthy();
      expect(Boolean(e.approvedBy)).toBe(Boolean(e.approvedOn));
    }
  });
});
