/**
 * Books and courses that a member opened from a file. Each module that offers this has its own library,
 * in three standard stores it declares: "files", "pages" and "pictures".
 */
import { getStore, type Store } from '@/core';

export type FileFormat = 'epub' | 'cartridge' | 'web';

/** Things found in a file that LifeLink does not show. */
export interface Omitted {
  media: number;
  forms: number;
  pictures: number;
  formulas: number;
  /** Quizzes, discussions and other parts that only work in the provider's own system. */
  activities: number;
}
export const nothingOmitted = (): Omitted => ({ media: 0, forms: 0, pictures: 0, formulas: 0, activities: 0 });

/** What the file says about itself. All of it is plain text and unchecked. */
export interface FileDetails {
  title?: string;
  creator?: string;
  publisher?: string;
  language?: string;
  rights?: string;
  licenceUrl?: string;
  /** The address was found in the text, so it may be about only a part, such as one picture. */
  licenceInText?: boolean;
}

export interface Book extends FileDetails {
  title: string;
  /** False while being saved. A record left that way belongs to an import that was interrupted. */
  ready: boolean;
  format: FileFormat;
  fileName: string;
  bytes: number;
  addedAt: string;
  pages: { title: string }[];
  pictures: number;
  omitted: Omitted;
}
export interface Page {
  html: string;
  /** Outside addresses, taken out of the text. A link says "number 3 of these". */
  links: string[];
}

export const pageKey = (book: string, n: number) => `${book}/${String(n).padStart(5, '0')}`;
const HOUR = 3_600_000;

export interface Library {
  /** Address of its books: "<base>/<id>" and "<base>/<id>/<page>". clean.ts lists the ones allowed. */
  readonly base: string;
  readonly books: Store<Book>;
  readonly pages: Store<Page>;
  readonly pictures: Store<Blob>;
  removeBook(id: string): Promise<void>;
  /** Clears what an interrupted import left behind. One that may still be running in another tab is spared. */
  removeUnfinished(now?: number): Promise<void>;
  bytes(): Promise<number>;
}

export function createLibrary(moduleId: string, base: string, onRemoved?: (id: string) => Promise<void>): Library {
  const books = getStore<Book>(moduleId, 'files');
  const pages = getStore<Page>(moduleId, 'pages');
  const pictures = getStore<Blob>(moduleId, 'pictures');
  const removeBook = async (id: string) => {
    const book = await books.get(id);
    if (!book) return;
    await books.put(id, { ...book, ready: false });
    for (let i = 0; i < book.pages.length; i++) await pages.delete(pageKey(id, i));
    for (let i = 0; i < book.pictures; i++) await pictures.delete(pageKey(id, i));
    await books.delete(id);
    await onRemoved?.(id);
  };
  return {
    base, books, pages, pictures, removeBook,
    async removeUnfinished(now = Date.now()) {
      for (const { key, value } of await books.list())
        if (!value.ready && now - Date.parse(value.addedAt) > HOUR) await removeBook(key);
    },
    bytes: async () => (await books.list()).reduce((sum, b) => sum + b.value.bytes, 0),
  };
}
