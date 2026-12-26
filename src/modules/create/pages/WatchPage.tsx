import { Film as FilmIcon, FolderOpen } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useT } from '@/core';
import { Banner, Button, Card, ListRow, PageHeader } from '@/ui';
import { all } from '../films/films';
import links from '../links.json';
import { OutLinks } from '../parts/OutLinks';
import { useVideoSound } from '../parts/useVideoSound';
import '../create.css';

export default function WatchPage() {
  const t = useT();
  const picker = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; url: string }>();
  const { problem, setProblem, events } = useVideoSound();
  useEffect(() => () => {
    if (file) URL.revokeObjectURL(file.url);
  }, [file]);
  return (
    <>
      <PageHeader title={t('create.watch')} intro={t('create.watch.intro')} back={{ to: '/create', label: t('create.name') }} />
      <div className="create-two create-watch">
        <section className="ll-stack-s" aria-labelledby="create-films">
          <h2 id="create-films">{t('create.films')}</h2>
          <p className="ll-muted">{t('create.films.detail')}</p>
          <ul className="ll-list create-places">
            {all.map((f) => <ListRow key={f.id} icon={FilmIcon} tint="enjoy-soft" title={f.title} detail={t('create.films.row', { about: t(`create.film.about.${f.id}`), minutes: Math.max(1, Math.round(f.seconds / 60)) })} to={`/create/watch/${f.id}`} />)}
          </ul>
        </section>
        <div className="ll-stack">
          <section className="ll-stack-s" aria-labelledby="create-own">
            <h2 id="create-own">{t('create.watch.own')}</h2>
            {file && (
              <figure className="ll-stack-s">
                <video {...events} src={file.url} controls playsInline preload="metadata" aria-label={file.name} />
                <figcaption className="ll-address">{file.name}</figcaption>
              </figure>
            )}
            {problem && <Banner tone="warn" live>{t(problem === 'kind' ? 'create.watch.kind' : `create.player.problem.${problem}`)}</Banner>}
            <div><Button icon={FolderOpen} onClick={() => picker.current?.click()}>{t(file ? 'create.watch.another' : 'create.watch.choose')}</Button></div>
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
          </section>
          <Card title={t('create.watch.owner')}>
            <div className="ll-stack-s">
              <p>{t('create.watch.ownerDetail')}</p>
              <OutLinks links={[{ ...links.videos, label: t('create.watch.ownerGo') }]} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
