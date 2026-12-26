import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useStore, useT } from '@/core';
import { Button, ButtonLink, Card, Dialog, PageHeader, useToast } from '@/ui';
import { NotHere } from '../parts/NotHere';
import { books, library, places } from '../read/library';
import '../create.css';

export default function BookPage() {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const id = useParams().file ?? '';
  const shelf = useStore(books);
  const reading = useStore(places);
  const [removing, setRemoving] = useState(false);
  const book = shelf.entries.find((e) => e.key === id)?.value;
  if (shelf.status === 'loading' || reading.status === 'loading') return null;
  if (!book?.ready) return <NotHere />;
  const at = reading.entries.find((e) => e.key === id)?.value;
  const left = Object.values(book.omitted).reduce((a, b) => a + b, 0);
  const remove = async () => {
    try {
      await library.removeBook(id);
      await navigate('/create/read', { replace: true });
    } catch {
      toast(t('create.failed'));
    }
  };
  return (
    <>
      <PageHeader title={book.title} intro={book.creator} back={{ to: '/create/read', label: t('create.read') }} />
      <div className="create-two">
        <div className="ll-stack">
          <div>
            <ButtonLink variant="primary" to={`/create/book/${id}/${(at?.page ?? 0) + 1}`}>{at ? t('create.book.carryOn', { page: at.page + 1 }) : t('create.book.start')}</ButtonLink>
          </div>
          <h2>{t('reader.contents')}</h2>
          <ol className="create-contents">
            {book.pages.map((p, i) => (
              <li key={i}><Link to={`/create/book/${id}/${i + 1}`} aria-current={at?.page === i ? 'page' : undefined}>{p.title || t('reader.untitled', { number: i + 1 })}</Link></li>
            ))}
          </ol>
        </div>
        <Card title={t('create.book.about')}>
          <div className="ll-stack-s">
            <p className="ll-address">{book.rights ?? t('create.book.noRights')}</p>
            {book.licenceUrl && !book.rights?.includes(book.licenceUrl) && <p className="ll-address ll-small">{book.licenceUrl}</p>}
            <p className="ll-muted ll-small">{t('create.book.unchecked')}</p>
            {left > 0 && <p className="ll-muted ll-small">{t('create.book.omitted', { count: left })}</p>}
            <div><Button variant="quiet" icon={Trash2} onClick={() => setRemoving(true)}>{t('create.book.remove')}</Button></div>
          </div>
        </Card>
      </div>
      {removing && (
        <Dialog
          title={t('create.book.removeTitle')} onClose={() => setRemoving(false)}
          actions={<><Button onClick={() => setRemoving(false)}>{t('common.cancel')}</Button><Button variant="danger" onClick={() => void remove()}>{t('create.book.remove')}</Button></>}
        >
          <p>{t('create.book.removeBody', { title: book.title })}</p>
        </Dialog>
      )}
    </>
  );
}
