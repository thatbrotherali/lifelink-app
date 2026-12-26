import { FileUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { formatNumber, noteActivity, useStore, useT } from '@/core';
import { Banner, Button, Card, ListRow, PageHeader } from '@/ui';
import { ImportError, LIMITS, type ImportProblem } from '../import/errors';
import { books, removeUnfinished } from '../library';
import '../learn.css';

const MB = 1024 * 1024;

export default function FilesPage() {
  const t = useT();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const running = useRef<AbortController>(undefined);
  const [work, setWork] = useState<{ done: number; total: number }>();
  const [problem, setProblem] = useState<ImportProblem>();
  const { status, entries } = useStore(books);
  const list = entries.filter((e) => e.value.ready).sort((a, b) => b.value.addedAt.localeCompare(a.value.addedAt));
  // Leaving the page stops the work, and nothing half-read stays behind.
  useEffect(() => {
    void removeUnfinished().catch(() => undefined);
    return () => running.current?.abort();
  }, []);

  const open = async (file: File) => {
    const control = new AbortController();
    running.current = control;
    setProblem(undefined);
    setWork({ done: 0, total: 0 });
    try {
      // Loaded only when needed. The service worker already has it, so this also works offline.
      const { openFile } = await import('../import/openFile');
      const id = await openFile(file, {
        signal: control.signal,
        onProgress: (done, total) => {
          noteActivity();
          setWork({ done, total });
        },
      });
      if (control.signal.aborted) return;
      await navigate(`/learn/file/${id}`);
    } catch (error) {
      setProblem(error instanceof ImportError ? error.code : 'damaged');
    } finally {
      setWork(undefined);
    }
  };

  return (
    <>
      <PageHeader title={t('learn.files')} intro={t('learn.files.intro')} back={{ to: '/learn', label: t('learn.back') }} />
      <div className="learn-page">
        <div className="learn-page__main ll-stack">
          <div className="learn-drop">
            {work ? (
              <div role="status" className="ll-stack-s">
                <strong>{t('learn.files.reading')}</strong>
                {work.total > 0 && <span aria-hidden>{t('learn.files.readingPage', work)}</span>}
                <div><Button onClick={() => running.current?.abort()}>{t('learn.files.stop')}</Button></div>
              </div>
            ) : (
              <>
                <Button variant="primary" icon={FileUp} onClick={() => input.current?.click()}>{t('learn.files.choose')}</Button>
                <p className="ll-muted ll-small">{t('learn.files.kinds', { size: `${formatNumber(LIMITS.fileBytes / MB)} MB` })}</p>
              </>
            )}
            {/* Phones often do not know these endings, so nothing is filtered out by `accept`. */}
            <input
              ref={input}
              type="file"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void open(file);
              }}
            />
          </div>
          {problem && (
            <Banner tone={problem === 'cancelled' ? 'info' : 'warn'} title={problem === 'cancelled' ? undefined : t('learn.import.error.title')} live>
              {t(`learn.import.error.${problem}`)}
            </Banner>
          )}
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
