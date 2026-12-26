import { Check, FileQuestion, NotebookPen, Trash2, Undo2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { formatDate, useT } from '@/core';
import { Button, ButtonLink, Dialog, EmptyState, PageHeader, useToast } from '@/ui';
import { books, removeBook, type Book } from '../library';
import { BookDetails, OmittedCard } from '../parts/BookDetails';
import { useLoaded, useProgressOf, useSaving } from '../parts/hooks';
import { notesPath } from '../paths';
import { setFinished } from '../progress';
import type { ItemRef } from '../types';
import '../learn.css';

export default function FilePage() {
  const id = useParams().file ?? '';
  const loaded = useLoaded(useCallback(async () => ({ book: await books.get(id) }), [id]));
  if (!loaded) return null;
  return loaded.book?.ready ? <BookView id={id} book={loaded.book} /> : <FileMissing />;
}

export function FileMissing() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('learn.files')} back={{ to: '/learn/files', label: t('learn.files') }} />
      <EmptyState icon={FileQuestion} title={t('learn.file.missing')}><p>{t('learn.file.missingDetail')}</p></EmptyState>
    </>
  );
}

function BookView({ id, book }: { id: string; book: Book }) {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const saving = useSaving();
  const ref: ItemRef = `imported:${id}`;
  const { ready, progress: mine } = useProgressOf(ref);
  const [removing, setRemoving] = useState(false);
  const page = mine?.page ?? 0;
  return (
    <>
      <PageHeader title={book.title} intro={book.creator} back={{ to: '/learn/files', label: t('learn.files') }} />
      <div className="learn-page">
        <div className="learn-page__main ll-stack">
          <div className="learn-actions">
            {ready && (
              <ButtonLink variant="primary" to={`/learn/file/${id}/${page + 1}`}>
                {mine?.startedAt ? t('learn.file.continue', { page: page + 1 }) : t('learn.file.start')}
              </ButtonLink>
            )}
            {mine?.startedAt && !mine.finishedAt && <Button icon={Check} onClick={() => void saving(setFinished(ref, book.title, true))}>{t('learn.item.finish')}</Button>}
            {mine?.finishedAt && <Button icon={Undo2} onClick={() => void saving(setFinished(ref, book.title, false))}>{t('learn.item.unfinish')}</Button>}
          </div>
          <p role="status" className="learn-status">{mine?.finishedAt && t('learn.status.finishedFile', { date: formatDate(mine.finishedAt) })}</p>
          <section aria-labelledby="learn-contents">
            <h2 id="learn-contents">{t('learn.file.contents')}</h2>
            <ol className="learn-contents">
              {book.pages.map((p, i) => (
                <li key={i}><Link to={`/learn/file/${id}/${i + 1}`} aria-current={mine?.startedAt && i === page ? 'page' : undefined}>{p.title || t('learn.file.untitled', { number: i + 1 })}</Link></li>
              ))}
            </ol>
          </section>
        </div>
        <div className="ll-stack">
          <BookDetails book={book} />
          <OmittedCard omitted={book.omitted} />
          <div className="learn-actions learn-actions--quiet">
            <ButtonLink variant="quiet" icon={NotebookPen} to={notesPath(ref)}>{t('learn.item.notes')}</ButtonLink>
            <Button variant="quiet" icon={Trash2} onClick={() => setRemoving(true)}>{t('learn.file.remove')}</Button>
          </div>
        </div>
      </div>
      {removing && (
        <Dialog
          title={t('learn.file.removeTitle')}
          onClose={() => setRemoving(false)}
          actions={
            <>
              <Button onClick={() => setRemoving(false)}>{t('common.cancel')}</Button>
              <Button
                variant="danger"
                onClick={() =>
                  void saving(removeBook(id)).then((ok) => {
                    if (!ok) return;
                    toast(t('learn.file.removed'));
                    void navigate('/learn/files', { replace: true });
                  })
                }
              >
                {t('learn.file.remove')}
              </Button>
            </>
          }
        >
          <p>{t('learn.file.removeBody', { title: book.title })}</p>
        </Dialog>
      )}
    </>
  );
}
