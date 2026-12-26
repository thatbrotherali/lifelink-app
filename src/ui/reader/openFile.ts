/** Reads one book or learning file, cleans every page and saves it for offline use. */
import { nothingOmitted, pageKey, type Book, type Library } from './library';
import { cleanPage, hasContent } from './clean';
import { ImportError, LIMITS } from './errors';
import { pageDetails, planFile } from './formats';
import { decodeText, licenceIn, line, parsePage } from './parse';
import { readPicture } from './picture';
import { openZip } from './zip';

export interface ImportOptions {
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}

const breathe = () => new Promise((done) => setTimeout(done, 0));

/** Resolves with the id of the new book. Throws ImportError, and then leaves nothing behind. */
export async function openFile(library: Library, file: File, { signal, onProgress }: ImportOptions = {}): Promise<string> {
  const id = crypto.randomUUID();
  try {
    return await run(library, id, file, signal, onProgress);
  } catch (error) {
    await library.removeBook(id).catch(() => undefined);
    if (error instanceof ImportError) throw error;
    if ((error as Error)?.name === 'QuotaExceededError') throw new ImportError('no-space');
    throw new ImportError('damaged', String(error));
  }
}

async function run(library: Library, id: string, file: File, signal: AbortSignal | undefined, onProgress: ImportOptions['onProgress']): Promise<string> {
  const { books, pages, pictures } = library;
  const stopIfAsked = () => {
    if (signal?.aborted) throw new ImportError('cancelled');
  };
  const start = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (String.fromCharCode(...start) === '%PDF') throw new ImportError('pdf');
  if (start[0] !== 0x50 || start[1] !== 0x4b) throw new ImportError('not-supported');
  if (file.size > LIMITS.fileBytes) throw new ImportError('too-big');
  await library.removeUnfinished();
  if ((await library.bytes()) + file.size > LIMITS.libraryBytes) throw new ImportError('library-full');

  const zip = await openZip(file);
  let textLeft = LIMITS.totalTextBytes;
  const readText = async (path: string) => {
    const bytes = await zip.read(path, Math.min(LIMITS.textBytes, textLeft));
    textLeft -= bytes.length;
    return decodeText(bytes);
  };
  const plan = await planFile(zip, readText);
  if (plan.pages.length === 0) throw new ImportError('empty');
  if (plan.pages.length > LIMITS.pages) throw new ImportError('too-many');

  const fallbackTitle = line(file.name.replace(/\.\w+$/, '').replaceAll('_', ' ')) ?? file.name;
  const book: Book = {
    ...plan.details,
    title: plan.details.title ?? fallbackTitle,
    ready: false,
    format: plan.format,
    fileName: line(file.name)!,
    bytes: file.size,
    addedAt: new Date().toISOString(),
    pages: plan.pages.map((p) => ({ title: p.title ?? '' })),
    pictures: 0,
    omitted: { ...nothingOmitted(), activities: plan.activities },
  };
  // Saved first and marked "not ready", so that an interrupted import can be found and cleared.
  await books.put(id, book);

  const numbers = new Map(plan.pages.map((p, i) => [p.path, i]));
  const known = new Map<string, Promise<number | undefined>>();
  let pictureBytesLeft = LIMITS.totalPictureBytes;
  const savePicture = async (path: string) => {
    // A picture that is missing, odd or too large is left out. It is no reason to refuse the book.
    if (!zip.has(path) || zip.sizeOf(path) > Math.min(LIMITS.pictureBytes, pictureBytesLeft)) return undefined;
    const bytes = await zip.read(path, LIMITS.pictureBytes).catch(() => undefined);
    const picture = bytes && readPicture(bytes);
    if (!bytes || !picture || picture.width * picture.height > LIMITS.picturePixels) return undefined;
    pictureBytesLeft -= bytes.length;
    const n = book.pictures++;
    await books.put(id, book); // The count first, so that cleaning up always finds every picture.
    await pictures.put(pageKey(id, n), new Blob([bytes], { type: picture.type }));
    return n;
  };
  const pictureAt = (path: string) => {
    if (!known.has(path)) known.set(path, savePicture(path));
    return known.get(path)!;
  };

  let inText: string | undefined;
  let hasText = false;
  for (const [i, planned] of plan.pages.entries()) {
    stopIfAsked();
    const source = await readText(planned.path);
    const doc = parsePage(source);
    const title = planned.title ?? line(doc.querySelector('h1, h2')?.textContent) ?? line(doc.title) ?? '';
    book.pages[i] = { title };
    const page = await cleanPage(doc, planned.path, { book: id, base: library.base, pageAt: (p) => numbers.get(p), pictureAt, omitted: book.omitted, title });
    hasText ||= hasContent(page.html);
    await pages.put(pageKey(id, i), page);
    // Many books state their licence only on their first or last pages.
    if (!book.licenceUrl && (i < 5 || i >= plan.pages.length - 5)) {
      book.licenceUrl = pageDetails(doc).licenceUrl;
      inText ??= licenceIn(source);
    }
    onProgress?.(i + 1, plan.pages.length);
    await breathe();
  }
  if (!hasText) throw new ImportError('empty');
  stopIfAsked();
  if (!book.licenceUrl && inText) {
    book.licenceUrl = inText;
    book.licenceInText = true;
  }
  book.ready = true;
  await books.put(id, book);
  return id;
}
