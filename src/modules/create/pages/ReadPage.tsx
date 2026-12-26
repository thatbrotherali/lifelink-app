import { BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router';
import { formatDate, formatNumber, useStore, useT } from '@/core';
import { Card, ListRow, PageHeader } from '@/ui';
import { LIMITS } from '@/ui/reader/errors';
import { FileOpener } from '@/ui/reader/FileOpener';
import links from '../links.json';
import { OutLinks } from '../parts/OutLinks';
import { books, library, places } from '../read/library';
import '../create.css';

const MB = 1024 * 1024;

export default function ReadPage() {
  const t = useT();
  const navigate = useNavigate();
  const { status, entries } = useStore(books);
  const reading = new Map(useStore(places).entries.map((e) => [e.key, e.value]));
  // The book that was read last comes first.
  const last = (key: string, added: string) => reading.get(key)?.at ?? added;
  const list = entries.filter((e) => e.value.ready).sort((a, b) => last(b.key, b.value.addedAt).localeCompare(last(a.key, a.value.addedAt)));
  return (
    <>
      <PageHeader title={t('create.read')} intro={t('create.read.intro')} back={{ to: '/create', label: t('create.name') }} />
      <div className="create-two">
        <div className="ll-stack">
          <h2>{t('create.read.shelf')}</h2>
          {status === 'ready' && list.length === 0 && <p className="ll-muted">{t('create.read.empty')}</p>}
          {list.length > 0 && (
            <ul className="ll-list create-places">
              {list.map(({ key, value: b }) => {
                const r = reading.get(key);
                return (
                  <ListRow
                    key={key} icon={BookOpen} title={b.title} to={`/create/book/${key}`}
                    detail={[b.creator, r ? t('create.read.at', { page: r.page + 1, total: b.pages.length }) : t('create.read.added', { date: formatDate(b.addedAt) })].filter(Boolean).join(', ')}
                  />
                );
              })}
            </ul>
          )}
          <FileOpener
            library={library}
            choose={t('create.read.choose')}
            kinds={t('create.read.kinds', { size: `${formatNumber(LIMITS.fileBytes / MB)} MB` })}
            onOpened={(id) => void navigate(`/create/book/${id}`)}
          />
        </div>
        <Card title={t('create.read.find')}>
          <div className="ll-stack">
            <p>{t('create.read.gutenberg')}</p>
            <OutLinks links={[links.gutenberg]} />
            <p>{t('create.read.owner')}</p>
            <OutLinks links={[{ ...links.books, label: t('create.read.ownerGo') }]} />
          </div>
        </Card>
      </div>
    </>
  );
}
