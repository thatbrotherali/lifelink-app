import { useCallback } from 'react';
import { useParams } from 'react-router';
import { Reader } from '@/ui/reader/Reader';
import { books, library, pageKey, pages } from '../library';
import { useLoaded } from '../parts/hooks';
import { openPage, progress } from '../progress';
import { FileMissing } from './FilePage';

export default function ReaderPage() {
  const params = useParams();
  const id = params.file ?? '';
  const n = Number(params.page) - 1;
  const load = useCallback(async () => {
    const [book, page, mine] = await Promise.all([
      books.get(id),
      pages.get(pageKey(id, Math.max(0, n || 0))),
      progress.get(`imported:${id}`),
    ]);
    return { book, page, block: mine?.page === n ? (mine.block ?? 0) : 0 };
  }, [id, n]);
  const loaded = useLoaded(load);
  if (!loaded) return null;
  const { book, page, block } = loaded;
  if (!book?.ready || !book.pages[n]) return <FileMissing />;
  return (
    <Reader
      library={library} id={id} n={n} book={book} page={page} startAt={block}
      onPlace={(b) => openPage(`imported:${id}`, book.title, n, book.pages.length, b).catch(() => undefined)}
    />
  );
}
