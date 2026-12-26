import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { pageKey, type Book, type Page } from '@/ui/reader/library';
import { Reader } from '@/ui/reader/Reader';
import { NotHere } from '../parts/NotHere';
import { books, library, places } from '../read/library';

export default function ReaderPage() {
  const params = useParams();
  const id = params.file ?? '';
  const n = Number(params.page) - 1;
  const [found, setFound] = useState<{ book?: Book; page?: Page; block: number }>();
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let current = true;
    Promise.all([books.get(id), library.pages.get(pageKey(id, Math.max(0, n || 0))), places.get(id)]).then(
      ([book, page, at]) => current && setFound({ book, page, block: at?.page === n ? at.block : 0 }),
      (e: unknown) => current && setError(e ?? new Error('Could not load')),
    );
    return () => {
      current = false;
    };
  }, [id, n]);
  if (error) throw error; // Shown by the module's error page, with "Try again".
  if (!found) return null;
  if (!found.book?.ready || !found.book.pages[n]) return <NotHere />;
  return (
    <Reader
      library={library} id={id} n={n} book={found.book} page={found.page} startAt={found.block}
      onPlace={(block) => places.put(id, { page: n, block, at: new Date().toISOString() }).catch(() => undefined)}
    />
  );
}
