import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LifeLinkModule } from '@/core';
import { useModuleInTests } from '@/test';
import { cartridge, epub, honestBook, hostileBook, png } from '../../../tests/fixtures/books';
import { makeZip, type ZipInput } from '../../../tests/fixtures/zip';
import { cleanStored, resolvePath } from './clean';
import { ImportError, LIMITS } from './errors';
import { createLibrary, pageKey } from './library';
import { openFile as openInto, type ImportOptions } from './openFile';
import { readPicture } from './picture';
import { openZip } from './zip';

// The reader must not know the modules, so this one exists only here.
useModuleInTests({ id: 'learn', nameKey: 'learn.x', strings: { en: {} }, stores: { files: 'standard', pages: 'standard', pictures: 'standard' } } as unknown as LifeLinkModule);
const library = createLibrary('learn', '/learn/file');
const { books, pages, pictures, removeBook, removeUnfinished } = library;
const openFile = (file: File, options?: ImportOptions) => openInto(library, file, options);

const fileOf = (files: ZipInput[], name = 'test.epub') => new File([makeZip(files)], name);
const problemOf = (work: Promise<unknown>) => work.then(() => 'opened', (e: unknown) => (e instanceof ImportError ? e.code : `other: ${String(e)}`));
const nothingLeft = async () => expect([await books.count(), await pages.count(), await pictures.count()]).toEqual([0, 0, 0]);
const oneFile = (f: Partial<ZipInput>) => makeZip([{ name: 'index.html', data: '<p>Hi', ...f }]);
const open = (bytes: Uint8Array<ArrayBuffer>, name = 'x.zip') => problemOf(openFile(new File([bytes], name)));

describe('honest files', () => {
  it('reads an EPUB: details, order, titles, pictures and links between pages', async () => {
    const id = await openFile(fileOf(honestBook));
    const book = (await books.get(id))!;
    expect(book).toMatchObject({
      ready: true, format: 'epub', title: 'Growing vegetables at home', creator: 'Test Writer', publisher: 'LifeLink tests', language: 'en',
      licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', pages: [{ title: 'Choosing a place' }, { title: 'Watering' }], pictures: 1,
    });
    const page = (await pages.get(pageKey(id, 0)))!;
    expect(page.html).not.toContain('<h1');
    expect(page.html).toContain(`href="#/learn/file/${id}/2?at=p-para20"`);
    expect(page.html).toContain('data-picture="0"');
    expect(page.html).toContain('<strong>six hours of sun</strong>');
    expect(page.html).toContain(`href="#/learn/file/${id}/1?go=0"`);
    expect(page.html).not.toContain('garden.example');
    expect(page.links).toEqual(['https://garden.example/guide']);
    // <a id="empty"/> must not swallow the rest of the paragraph.
    expect(page.html).toContain('<a id="p-empty"></a>');
  });

  it('reads a Common Cartridge in the order of its menu, and counts what it leaves out', async () => {
    const id = await openFile(fileOf(cartridge, 'c.imscc'));
    const book = (await books.get(id))!;
    expect(book).toMatchObject({ format: 'cartridge', title: 'Fractions for cooking', licenceUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/', omitted: { activities: 1 } });
    expect(book.pages.map((p) => p.title)).toEqual(['Halves and quarters', 'Cups and spoons']);
    expect((await pages.get(pageKey(id, 0)))!.html).toContain(`#/learn/file/${id}/2`);
  });

  it('reads web pages in a zip, first page first, and says when no licence was found', async () => {
    const id = await openFile(fileOf([
      { name: 'site/2.html', data: '<title>Two</title><p>Second' },
      { name: 'site/10.html', data: '<title>Ten</title><p>Third' },
      { name: 'site/index.html', data: '<html lang="fr"><title>Accueil</title><p>Bonjour' },
    ], 'My_site.zip'));
    const book = (await books.get(id))!;
    expect(book.pages.map((p) => p.title)).toEqual(['Accueil', 'Two', 'Ten']);
    expect(book).toMatchObject({ title: 'Accueil', language: 'fr' });
    expect(book.licenceUrl).toBeUndefined();
    expect(book.rights).toBeUndefined();
  });

  it('finds a licence stated on a page, and marks one that is only mentioned in the text', async () => {
    const stated = await openFile(fileOf([{ name: 'index.html', data: '<p>Hi <a rel="license" href="https://creativecommons.org/licenses/by/4.0/">CC</a>' }]));
    expect((await books.get(stated))).toMatchObject({ licenceUrl: 'https://creativecommons.org/licenses/by/4.0/' });
    expect((await books.get(stated))!.licenceInText).toBeUndefined();
    const mentioned = await openFile(fileOf([{ name: 'index.html', data: '<p>Photo: https://creativecommons.org/licenses/by-sa/3.0/ by Jo' }]));
    expect((await books.get(mentioned))).toMatchObject({ licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/', licenceInText: true });
  });

  it('removes a book completely', async () => {
    const id = await openFile(fileOf(honestBook));
    await removeBook(id);
    await nothingLeft();
  });

  it('clears an import that was interrupted, but not one that may still be running', async () => {
    const id = await openFile(fileOf(honestBook));
    const book = (await books.get(id))!;
    await books.put(id, { ...book, ready: false });
    await removeUnfinished();
    expect(await books.count()).toBe(1);
    await removeUnfinished(Date.now() + 2 * 3_600_000);
    await nothingLeft();
  });
});

describe('hostile pages', () => {
  it('keeps the words and drops everything that could act, load or imitate', async () => {
    const id = await openFile(fileOf(hostileBook));
    const page = (await pages.get(pageKey(id, 0)))!;
    for (const words of ['Hello', 'Inside the form', 'Styled', 'Last words']) expect(page.html).toContain(words);
    expect(page.html).not.toMatch(/evil\.example|pwned|javascript:|data:|<script|<svg|<math|<iframe|<object|<embed|<form|<input|<button|<video|<audio|<style|<link|<meta|<base/i);
    expect(page.html).not.toMatch(/\s(on\w+|style|class|src|srcset|target|ping|background|action|data-from)=/i);
    expect(page.html).not.toContain('id="root"');
    const hrefs = [...page.html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    // "#/me/settings" can only become a place on the same page, never an address in LifeLink.
    expect(hrefs).toEqual([`#/learn/file/${id}/1?at=p-_me_settings`, `#/learn/file/${id}/1?go=0`]);
    expect(page.links).toEqual(['https://evil.example/ok']);
    expect(await pictures.count()).toBe(0);
    // Details are kept as plain text and shown as text by React.
    expect((await books.get(id))!.title).toBe('<img src=x onerror=window.pwned=1>');
  });

  it('works on ordinary HTML that browsers repair', async () => {
    const tricky = '<p>ok</p><noscript><p title="</noscript><img src=x onerror=window.pwned=1>"></noscript><math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=window.pwned=1&gt;"></table></math><svg></p><style><a id="</style><img src=1 onerror=window.pwned=1>">';
    const id = await openFile(fileOf([{ name: 'index.html', data: tricky }]));
    const box = document.createElement('div');
    box.innerHTML = (await pages.get(pageKey(id, 0)))!.html;
    expect(box.textContent).toContain('ok');
    for (const e of box.querySelectorAll('*')) expect([...e.attributes].filter((a) => a.name.startsWith('on') || a.name === 'src')).toEqual([]);
  });

  it('cleans again when shown, in case what was stored has been changed', () => {
    const kept = '<p>Fine <img data-picture="3" alt="x"></p><table><tbody><tr><td colspan="2">a</td></tr></tbody></table>';
    expect(cleanStored(kept)).toBe(kept);
    expect(cleanStored('<img src="https://evil.example/a.png" data-picture="1"><a href="https://evil.example">x</a><a href="#/me/settings">y</a><p onclick="x()">z</p>'))
      .toBe('<img data-picture="1"><a>x</a><a>y</a><p>z</p>');
  });

  it('keeps addresses inside the file', () => {
    expect(resolvePath('a/b/c.html', '../d.html#x')).toEqual({ path: 'a/d.html', hash: 'x' });
    expect(resolvePath('a.html', '../../../etc/passwd')).toEqual({ path: 'etc/passwd', hash: '' });
    expect(resolvePath('a.html', 'javascript:x')).toBeUndefined();
    expect(resolvePath('a.html', '//host/x')).toBeUndefined();
  });
});

describe('files that are refused', () => {
  afterEach(nothingLeft);

  it('says what other kinds of file are', async () => {
    expect(await problemOf(openFile(new File(['%PDF-1.7 ...'], 'a.pdf')))).toBe('pdf');
    expect(await problemOf(openFile(new File(['hello'], 'a.txt')))).toBe('not-supported');
    expect(await problemOf(openFile(new File([], 'empty')))).toBe('not-supported');
    expect(await open(oneFile({ name: 'h5p.json', data: '{}' }))).toBe('h5p');
    expect(await open(oneFile({ name: 'photo.jpg' }))).toBe('not-supported');
    expect(await open(makeZip([{ name: 'imsmanifest.xml', data: '<manifest xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_v1p3"/>' }]))).toBe('scorm');
  });

  it('refuses names that point outside the file, and links', async () => {
    for (const name of ['../evil.html', '/etc/x.html', 'a/../../x.html', 'C:\\x.html', 'a\\b.html', 'a\0.html']) expect(await open(oneFile({ name }))).toBe('unsafe-names');
    expect(await open(oneFile({ mode: 0xa1ff }))).toBe('unsafe-names');
  });

  it('stops a bomb that admits its size', async () => {
    expect(await open(oneFile({ data: new Uint8Array(30 * 1024 * 1024) }))).toBe('expands');
  });

  it('stops a bomb that lies about its size, without unpacking it all', async () => {
    const bytes = oneFile({ data: new Uint8Array(200 * 1024 * 1024), claim: { size: 500 } });
    const started = performance.now();
    expect(await open(bytes)).toBe('expands');
    expect(performance.now() - started).toBeLessThan(5_000);
  });

  it('refuses entries that share the same bytes, or appear twice', async () => {
    expect(await open(makeZip([{ name: 'index.html', data: '<p>a' }, { name: 'b.html', data: '<p>b', claim: { offset: 0 } }]))).toBe('damaged');
    expect(await open(makeZip([{ name: 'index.html', data: '<p>a' }, { name: 'index.html', data: '<p>b' }]))).toBe('damaged');
  });

  it('refuses too many parts, locked files, damage and files without text', async () => {
    expect(await open(makeZip(Array.from({ length: LIMITS.entries + 1 }, (_, i) => ({ name: `${i}.html`, data: '' }))))).toBe('too-many');
    expect(await open(oneFile({ flags: 1 }))).toBe('locked');
    expect(await open(oneFile({ claim: { crc: 1 } }))).toBe('damaged');
    const cut = makeZip(honestBook);
    expect(await open(cut.slice(0, cut.length - 100))).toBe('damaged');
    expect(await open(oneFile({ data: '<p><script>x</script>' }))).toBe('empty');
  });

  it('refuses growing entity definitions and copy-protected books', async () => {
    const lol = '<!DOCTYPE x [<!ENTITY a "ha"><!ENTITY b "&a;&a;&a;">]>';
    const book = honestBook.map((f) => (f.name.endsWith('.opf') ? { ...f, data: (f.data as string).replace('?>', `?>${lol}`) } : f));
    expect(await problemOf(openFile(fileOf(book)))).toBe('damaged');
    const encrypted = (algorithm: string): ZipInput => ({ name: 'META-INF/encryption.xml', data: `<encryption><EncryptedData><EncryptionMethod Algorithm="${algorithm}"/></EncryptedData></encryption>` });
    expect(await problemOf(openFile(fileOf([...honestBook, encrypted('http://www.w3.org/2001/04/xmlenc#aes128-cbc')])))).toBe('locked');
  });

  it('refuses a file over the limit before reading it, and a full library', async () => {
    const big = new File(['PK\x03\x04'], 'big.epub');
    Object.defineProperty(big, 'size', { value: LIMITS.fileBytes + 1 });
    expect(await problemOf(openFile(big))).toBe('too-big');
    vi.spyOn(books, 'list').mockResolvedValue([{ key: 'x', value: { bytes: LIMITS.libraryBytes, ready: true } as never }]);
    expect(await problemOf(openFile(fileOf(honestBook)))).toBe('library-full');
    vi.restoreAllMocks();
  });

  it('leaves nothing behind when stopped halfway', async () => {
    const control = new AbortController();
    expect(await problemOf(openFile(fileOf(honestBook), { signal: control.signal, onProgress: () => control.abort() }))).toBe('cancelled');
  });
});

describe('details', () => {
  it('accepts scrambled fonts, which are common in open books', async () => {
    const fonts: ZipInput = { name: 'META-INF/encryption.xml', data: '<encryption><EncryptionMethod Algorithm="http://www.idpf.org/2008/embedding"/><EncryptionMethod Algorithm="http://ns.adobe.com/pdf/enc#RC"/></encryption>' };
    expect(await problemOf(openFile(fileOf([...honestBook, fonts])))).toBe('opened');
  });

  it('leaves out pictures that are not what they claim, or are enormous', async () => {
    const body = '<p>Text <img src="a.png" alt="not a picture"/><img src="b.png" alt="huge"/><img src="c.svg" alt="drawing"/></p>';
    const id = await openFile(fileOf(epub({
      pages: [{ file: 'p.xhtml', title: 'P', body }],
      extra: [
        { name: 'OEBPS/a.png', data: '<html><script>window.pwned=1</script></html> padding padding' },
        { name: 'OEBPS/b.png', data: png(4, 4, [60_000, 60_000]) },
        { name: 'OEBPS/c.svg', data: '<svg xmlns="http://www.w3.org/2000/svg" onload="window.pwned=1"/>' },
      ],
    })));
    expect(await pictures.count()).toBe(0);
    expect((await books.get(id))!.omitted.pictures).toBe(3);
    expect((await pages.get(pageKey(id, 0)))!.html).toContain('[huge]');
  });

  it('knows pictures by their bytes', () => {
    expect(readPicture(png(240, 120))).toEqual({ type: 'image/png', width: 240, height: 120 });
    const gif = new Uint8Array(40);
    gif.set(Buffer.from('GIF89a'));
    gif.set([10, 0, 20, 0], 6);
    expect(readPicture(gif)).toEqual({ type: 'image/gif', width: 10, height: 20 });
    const jpeg = new Uint8Array(40);
    jpeg.set([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8, 0, 50, 0, 60, 3]);
    expect(readPicture(jpeg)).toEqual({ type: 'image/jpeg', width: 60, height: 50 });
  });

  it('never returns more than was asked for', async () => {
    const zip = await openZip(new Blob([oneFile({ data: 'x'.repeat(1000) })]));
    expect(await problemOf(zip.read('index.html', 999))).toBe('expands');
    expect((await zip.read('index.html', 1000)).length).toBe(1000);
  });
});
