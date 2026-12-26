import { Play } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { useT } from '@/core';
import { useOnline } from '@/platform';
import { Banner, Card, PageHeader } from '@/ui';
import { filmById, HOST, LICENCES, type Film } from '../films/films';
import { useAskFirst } from '../parts/AskFirst';
import { NotHere } from '../parts/NotHere';
import { OutLinks } from '../parts/OutLinks';
import { useVideoSound } from '../parts/useVideoSound';
import '../create.css';

export default function FilmPage() {
  const film = filmById(useParams().film);
  return film ? <FilmView key={film.id} film={film} /> : <NotHere />;
}

function FilmView({ film }: { film: Film }) {
  const t = useT();
  const online = useOnline();
  const { ask, dialog } = useAskFirst();
  const { problem, setProblem, events } = useVideoSound();
  // Nothing is asked of the film's sender until the member presses play.
  const [open, setOpen] = useState(false);
  const licence = LICENCES[film.licence];
  return (
    <>
      <PageHeader title={film.title} intro={t(`create.film.about.${film.id}`)} back={{ to: '/create/watch', label: t('create.watch') }} />
      <div className="create-two create-watch">
        <div className="ll-stack-s">
          {open ? (
            <video {...events} src={film.file} controls autoPlay playsInline muted={film.silent} aria-label={film.title} />
          ) : (
            <div className="create-screen">
              <button type="button" className="create-play" aria-label={t('create.track.play', { title: film.title })} onClick={() => ask(HOST, () => { setProblem(undefined); setOpen(true); })}><Play aria-hidden fill="currentColor" /></button>
            </div>
          )}
          {problem && <Banner tone="warn" live>{t(problem === 'kind' ? (online ? 'create.film.missing' : 'create.film.offline') : `create.player.problem.${problem}`)}</Banner>}
          <p>{t('create.film.facts', { year: String(film.year), minutes: Math.max(1, Math.round(film.seconds / 60)), size: `${film.mb} MB` })}</p>
          <p>{t(film.silent ? 'create.film.silent' : film.speech ? 'create.film.speech' : 'create.film.noSpeech')}</p>
          <p>{t(`create.film.for.${film.id}`)}</p>
        </div>
        <Card title={t('create.rights.title')}>
          <div className="ll-stack-s">
            <p>{film.credit}</p>
            <p>{licence ? t('create.film.licence', { licence: licence.name }) : t('create.film.public')}</p>
            <p>{t('create.film.host', { who: HOST })}</p>
            <OutLinks links={[{ name: licence ? 'Blender' : HOST, url: film.site, label: t('create.film.site') }, ...(licence ? [{ name: 'Creative Commons', url: licence.url, label: t('create.film.licenceGo') }] : [])]} />
          </div>
        </Card>
      </div>
      {dialog}
    </>
  );
}
