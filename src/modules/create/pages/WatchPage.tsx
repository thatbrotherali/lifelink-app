import { Clapperboard, FolderOpen } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { claimSound, soundInterruption, useT } from '@/core';
import { Banner, Button, Card, PageHeader } from '@/ui';
import links from '../links.json';
import { OutLinks } from '../parts/OutLinks';
import '../create.css';

export default function WatchPage() {
  const t = useT();
  const picker = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<{ name: string; url: string }>();
  const [problem, setProblem] = useState<'kind' | 'call' | 'sos'>();
  const [stop] = useState(() => () => video.current?.pause());
  const release = useRef<() => void>(undefined);
  useEffect(() => () => {
    release.current?.();
    if (file) URL.revokeObjectURL(file.url);
  }, [file]);
  return (
    <>
      <PageHeader title={t('create.watch')} intro={t('create.watch.intro')} back={{ to: '/create', label: t('create.name') }} />
      <div className="create-two create-watch">
        <div className="ll-stack">
          {file ? (
            <figure className="ll-stack-s">
              <video
                ref={video} src={file.url} controls playsInline preload="metadata" aria-label={file.name}
                onPlay={() => {
                  const free = claimSound(stop);
                  if (!free) {
                    stop();
                    return setProblem(soundInterruption());
                  }
                  release.current = free;
                  setProblem(undefined);
                }}
                onPause={() => release.current?.()}
                onError={() => setProblem('kind')}
              />
              <figcaption className="ll-address">{file.name}</figcaption>
            </figure>
          ) : (
            <div className="create-screen"><Clapperboard size={40} aria-hidden /></div>
          )}
          {problem && <Banner tone="warn" live>{t(problem === 'kind' ? 'create.watch.kind' : `create.player.problem.${problem}`)}</Banner>}
          <div><Button variant={file ? 'secondary' : 'primary'} icon={FolderOpen} onClick={() => picker.current?.click()}>{t(file ? 'create.watch.another' : 'create.watch.choose')}</Button></div>
          <p className="ll-muted ll-small">{t('create.watch.note')}</p>
          <input
            ref={picker} type="file" accept="video/*" hidden
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              e.target.value = '';
              if (!chosen) return;
              setProblem(undefined);
              setFile({ name: chosen.name, url: URL.createObjectURL(chosen) });
            }}
          />
        </div>
        <Card title={t('create.watch.owner')}>
          <div className="ll-stack-s">
            <p>{t('create.watch.ownerDetail')}</p>
            <OutLinks links={[{ ...links.videos, label: t('create.watch.ownerGo') }]} />
          </div>
        </Card>
      </div>
    </>
  );
}
