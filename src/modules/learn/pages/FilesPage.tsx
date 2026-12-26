import { useNavigate } from 'react-router';
import { formatNumber, useStore, useT } from '@/core';
import { Card, ListRow, PageHeader } from '@/ui';
import { LIMITS } from '@/ui/reader/errors';
import { FileOpener } from '@/ui/reader/FileOpener';
import { books, library } from '../library';
import '../learn.css';

const MB = 1024 * 1024;

export default function FilesPage() {
  const t = useT();
  const navigate = useNavigate();
  const { status, entries } = useStore(books);
  const list = entries.filter((e) => e.value.ready).sort((a, b) => b.value.addedAt.localeCompare(a.value.addedAt));

  return (
    <>
      <PageHeader title={t('learn.files')} intro={t('learn.files.intro')} back={{ to: '/learn', label: t('learn.back') }} />
      <div className="learn-page">
        <div className="learn-page__main ll-stack">
          <FileOpener
            library={library}
            choose={t('learn.files.choose')}
            kinds={t('learn.files.kinds', { size: `${formatNumber(LIMITS.fileBytes / MB)} MB` })}
            onOpened={(id) => void navigate(`/learn/file/${id}`)}
          />
          <Card title={t('learn.files.list')} flush={list.length > 0} className="learn-files">
            {status === 'ready' && list.length === 0 && <p className="ll-muted">{t('learn.files.empty')}</p>}
            {list.length > 0 && (
              <ul className="ll-list">
                {list.map(({ key, value: b }) => (
                  <ListRow key={key} title={b.title} detail={[b.creator, t('learn.files.pages', { count: b.pages.length })].filter(Boolean).join(', ')} to={`/learn/file/${key}`} />
                ))}
              </ul>
            )}
          </Card>
        </div>
        <Card title={t('learn.files.where')}>
          <div className="ll-stack-s">
            <p>{t('learn.files.whereDetail')}</p>
            <p>{t('learn.files.only')}</p>
          </div>
        </Card>
      </div>
    </>
  );
}
