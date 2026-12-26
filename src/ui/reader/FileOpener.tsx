import { FileUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { noteActivity, useT } from '@/core';
import { Banner, Button } from '../components';
import { ImportError, type ImportProblem } from './errors';
import type { Library } from './library';
import './reader.css';

/** The button that opens a file into a library, with progress, a way to stop, and plain reasons for a refusal. */
export function FileOpener({ library, choose, kinds, check, onOpened }: {
  library: Library;
  choose: string;
  kinds: string;
  /** Refuses a file before it is read, for places that take fewer kinds. */
  check?: (file: File) => ImportProblem | undefined;
  onOpened: (id: string) => void;
}) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const running = useRef<AbortController>(undefined);
  const [work, setWork] = useState<{ done: number; total: number }>();
  const [problem, setProblem] = useState<ImportProblem>();
  // Leaving the page stops the work, and nothing half-read stays behind.
  useEffect(() => {
    void library.removeUnfinished().catch(() => undefined);
    return () => running.current?.abort();
  }, [library]);

  const open = async (file: File) => {
    const control = new AbortController();
    running.current = control;
    const refused = check?.(file);
    setProblem(refused);
    if (refused) return;
    setWork({ done: 0, total: 0 });
    try {
      // Loaded only when needed. The service worker already has it, so this also works offline.
      const { openFile } = await import('./openFile');
      const id = await openFile(library, file, {
        signal: control.signal,
        onProgress: (done, total) => {
          noteActivity();
          setWork({ done, total });
        },
      });
      if (!control.signal.aborted) onOpened(id);
    } catch (error) {
      setProblem(error instanceof ImportError ? error.code : 'damaged');
    } finally {
      setWork(undefined);
    }
  };

  return (
    <>
      <div className="ll-open-file">
        {work ? (
          <div role="status" className="ll-stack-s">
            <strong>{t('reader.reading')}</strong>
            {work.total > 0 && <span aria-hidden>{t('reader.readingPage', work)}</span>}
            <div><Button onClick={() => running.current?.abort()}>{t('reader.stop')}</Button></div>
          </div>
        ) : (
          <>
            <Button variant="primary" icon={FileUp} onClick={() => input.current?.click()}>{choose}</Button>
            <p className="ll-muted ll-small">{kinds}</p>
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
        <Banner tone={problem === 'cancelled' ? 'info' : 'warn'} title={problem === 'cancelled' ? undefined : t('reader.error.title')} live>
          {t(`reader.error.${problem}`)}
        </Banner>
      )}
    </>
  );
}
