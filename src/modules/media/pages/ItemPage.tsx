import { Bookmark, BookmarkCheck, Play, RotateCcw, RotateCw, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { claimSound, soundInterruption, useStore, useT } from '@/core';
import { useOnline } from '@/platform';
import { Banner, Button, ButtonLink, Card, IconButton, PageHeader, Select, useToast } from '@/ui';
import { nameOf, open as openItem, sources } from '../libraries';
import { Cover, digits, GoOut, OpenLibraries, PlayToggle, spoken, useClock, useLibraries, useNow } from '../parts/bits';
import { NotHere } from '../parts/NotHere';
import { goTo, partOf, play, setSpeed, speed, step } from '../player';
import { count, places, saved } from '../store';
import { keyOf, KINDS, pathOf, type Item, type Kind, type Opened, type SourceId } from '../types';
import '../media.css';

export default function ItemPage() {
  const { kind, source, id } = useParams();
  const { ready, open, agree } = useLibraries();
  const t = useT();
  if (!id || !KINDS.includes(kind as Kind) || !sources.includes(source as SourceId)) return <NotHere />;
  if (!ready) return null;
  // A link from a friend can lead here before the libraries were ever opened.
  if (!open) return <><PageHeader title={t(`media.kind.${kind}.one`)} back={{ to: '/media', label: t('media.name') }} /><div className="media"><OpenLibraries onAgree={agree} /></div></>;
  return <Loaded key={`${source}/${id}`} source={source as SourceId} id={id} kind={kind as Kind} />;
}

function Loaded({ source, id, kind }: { source: SourceId; id: string; kind: Kind }) {
  const t = useT();
  const online = useOnline();
  const playing = useNow();
  const [round, setRound] = useState(0);
  // What is playing is known already, also without a connection.
  const [state, setState] = useState<{ is: 'waiting' | 'failed' | 'gone' } | { is: 'here'; opened: Opened }>(() => {
    const o = playing?.opened;
    return o && o.item.source === source && o.item.id === id ? { is: 'here', opened: o } : { is: 'waiting' };
  });
  const here = state.is === 'here';
  useEffect(() => {
    if (here) return;
    const stop = new AbortController();
    openItem(source, id, kind, stop.signal).then((o) => setState(o ? { is: 'here', opened: o } : { is: 'gone' }), () => stop.signal.aborted || setState({ is: 'failed' }));
    return () => stop.abort();
  }, [source, id, kind, round, here]);
  if (state.is === 'gone') return <NotHere />;
  if (state.is !== 'here') {
    return (
      <>
        <PageHeader title={t(`media.kind.${kind}.one`)} back={{ to: `/media/${kind}`, label: t(`media.kind.${kind}`) }} />
        {state.is === 'failed'
          ? <Banner tone="warn"><p>{t(online ? 'media.noAnswer' : 'media.offline')}</p><Button onClick={() => { setState({ is: 'waiting' }); setRound((n) => n + 1); }}>{t('media.again')}</Button></Banner>
          : <p role="status">{t('media.looking')}</p>}
      </>
    );
  }
  return <View opened={state.opened} />;
}

function View({ opened }: { opened: Opened }) {
  const t = useT();
  const { item, about } = opened;
  const facts = [item.maker, item.year, item.seconds && spoken(t, item.seconds)].filter(Boolean).join(', ');
  const name = nameOf(item.source);
  return (
    <>
      <PageHeader title={item.title || t(`media.kind.${item.kind}.one`)} intro={facts} back={{ to: `/media/${item.kind}`, label: t(`media.kind.${item.kind}`) }} />
      <div className="media-two media">
        <div className="ll-stack">
          {opened.play === 'video' ? <Film opened={opened} /> : opened.play === 'audio' ? <Sound opened={opened} /> : opened.play === 'picture' ? <img className="media-picture" src={opened.parts[0]?.url} alt={item.title || t('media.kind.picture.one')} referrerPolicy="no-referrer" /> : <Outside item={item} />}
          <Actions item={item} />
          {about && <section className="ll-stack-s" aria-labelledby="media-about"><h2 id="media-about">{t('media.aboutThis')}</h2><p className="media-about">{about}</p></section>}
        </div>
        <Card title={t('media.credit')}>
          <div className="ll-stack-s">
            {item.kind !== 'radio' && <p>{item.maker ? t('media.credit.maker', { maker: item.maker }) : t('media.credit.noMaker')}</p>}
            <p>{item.licence ? t(item.licence.name === 'public' ? 'media.licence.public' : 'media.licence.cc', { licence: item.licence.name }) : t(`media.licence.none.${item.kind}`)}</p>
            <p>{t('media.credit.from', { name })}</p>
            {(item.kind === 'film' || item.kind === 'music' || item.kind === 'podcast') && <p>{t('media.unrated')}</p>}
            <div className="ll-row">
              {!item.opens && <GoOut url={item.page} name={name} label={t('media.itsPage')} />}
              {item.licence && <GoOut url={item.licence.url} name="Creative Commons" label={t('media.licence.go')} />}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function Outside({ item }: { item: Item }) {
  const t = useT();
  return (
    <div className="media-outside">
      <Cover item={item} />
      <div className="ll-stack-s">
        <p>{item.opens ? t('media.outside.owner', item.opens) : t(item.kind === 'book' ? 'media.outside.book' : 'media.outside')}</p>
        <div><GoOut primary url={item.page} name={item.opens?.name ?? nameOf(item.source)} label={item.opens ? t('media.outside.listen', { name: item.opens.name }) : t(item.kind === 'book' ? 'media.outside.read' : 'media.outside.go')} /></div>
      </div>
    </div>
  );
}

function Actions({ item }: { item: Item }) {
  const t = useT();
  const toast = useToast();
  const key = keyOf(item);
  const isSaved = useStore(saved).entries.some((e) => e.key === key);
  const share = `/moments/new?${new URLSearchParams({ title: item.title, by: item.maker ?? '', to: pathOf(item) })}`;
  return (
    <div className="ll-row">
      <Button
        icon={isSaved ? BookmarkCheck : Bookmark} aria-pressed={isSaved}
        onClick={() => void (isSaved ? saved.delete(key) : saved.put(key, { ...item, at: new Date().toISOString() })).catch(() => toast(t('media.failed')))}
      >{t(isSaved ? 'media.isSaved' : 'media.save')}</Button>
      <ButtonLink icon={Send} to={share}>{t('media.share')}</ButtonLink>
    </div>
  );
}

function Film({ opened }: { opened: Opened }) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const release = useRef<() => void>(undefined);
  const since = useRef<number>(undefined);
  const [on, setOn] = useState(false);
  const [problem, setProblem] = useState<string>();
  const key = keyOf(opened.item);
  const { status, entries } = useStore(places);
  const [stop] = useState(() => () => video.current?.pause());
  const part = opened.parts[0]!;
  const was = entries.find((e) => e.key === key)?.value.seconds;
  const tally = () => {
    if (since.current !== undefined) count(opened.item, Math.round((performance.now() - since.current) / 1000));
    since.current = undefined;
  };
  const keep = () => {
    const at = video.current?.currentTime ?? 0;
    if (at > 30) void places.put(key, { item: opened.item, part: 0, title: opened.item.title, seconds: Math.floor(at), at: new Date().toISOString() }).catch(() => undefined);
  };
  useEffect(() => () => release.current?.(), []);
  return (
    <div className="ll-stack-s">
      {on ? (
        <video
          ref={video} src={part.url} controls autoPlay playsInline aria-label={opened.item.title}
          onLoadedMetadata={(e) => { if (was) e.currentTarget.currentTime = was; }}
          onPlay={() => {
            const free = claimSound(stop);
            if (!free) {
              stop();
              return setProblem(soundInterruption());
            }
            release.current = free;
            since.current = performance.now();
            setProblem(undefined);
          }}
          onPause={() => { release.current?.(); tally(); keep(); }}
          onEnded={() => void places.delete(key).catch(() => undefined)}
          onError={() => setProblem('missing')}
        />
      ) : (
        <div className="media-screen">
          <Cover item={opened.item} />
          <button type="button" className="media-play" disabled={status === 'loading'} aria-label={was ? t('media.film.on', { time: digits(was) }) : t('media.playIt', { title: opened.item.title })} onClick={() => setOn(true)}><Play aria-hidden fill="currentColor" /></button>
        </div>
      )}
      {problem && <Banner tone="warn" live>{t(`media.problem.${problem}`)}</Banner>}
      {was && !on ? <p>{t('media.film.on', { time: digits(was) })}</p> : null}
    </div>
  );
}

function Sound({ opened }: { opened: Opened }) {
  const t = useT();
  const n = useNow();
  const { at, of } = useClock();
  const { status, entries } = useStore(places);
  const [all, setAll] = useState(false);
  const [rate, setRate] = useState(speed.get());
  const key = keyOf(opened.item);
  const mine = n && keyOf(n.opened.item) === key ? n : undefined;
  const was = entries.find((e) => e.key === key)?.value;
  const live = opened.parts[0]?.live;
  const list = all ? opened.parts : opened.parts.slice(0, 12);
  return (
    <div className="ll-stack">
      <section className="media-player" aria-label={t('media.player')}>
        <Cover item={opened.item} />
        <div className="ll-stack-s">
          {mine ? (
            <>
              <p><strong>{partOf(mine).title}</strong></p>
              {live ? <p role="status">{t(mine.status === 'playing' ? 'media.live' : mine.status === 'loading' ? 'media.connecting' : 'media.stopped')}</p> : (
                <div className="media-seek">
                  <input type="range" min={0} max={Math.max(1, Math.floor(of))} value={Math.min(Math.floor(at), Math.floor(of) || 0)} aria-label={t('media.seek')} aria-valuetext={t('media.seek.of', { at: digits(at), of: digits(of) })} onChange={(e) => goTo(Number(e.target.value))} />
                  <span>{digits(at)}</span><span>{digits(of)}</span>
                </div>
              )}
              <div className="media-buttons">
                {!live && <IconButton icon={RotateCcw} label={t('media.back')} onClick={() => step(-15)} />}
                <PlayToggle />
                {!live && <IconButton icon={RotateCw} label={t('media.forward')} onClick={() => step(30)} />}
              </div>
              {mine.problem && <Banner tone="warn" live>{t(`media.problem.${mine.problem}`)}</Banner>}
              {mine.status === 'finished' && <p role="status">{t('media.finished')}</p>}
            </>
          ) : (
            <Button variant="primary" icon={Play} disabled={status === 'loading'} onClick={() => play(opened, was && opened.parts[was.part] ? was.part : 0, was?.seconds)}>{was ? t('media.film.on', { time: digits(was.seconds) }) : t(live ? 'media.listenLive' : opened.item.kind === 'podcast' ? 'media.playNewest' : 'media.play')}</Button>
          )}
          {mine && (opened.item.kind === 'audiobook' || opened.item.kind === 'podcast') && (
            <Select label={t('media.speed')} value={String(rate)} onChange={(e) => { setRate(Number(e.target.value)); setSpeed(Number(e.target.value)); }} options={['0.75', '1', '1.25', '1.5', '2'].map((v) => ({ value: v, label: v === '1' ? t('media.speed.normal') : `${v}×` }))} />
          )}
        </div>
      </section>
      {opened.parts.length > 1 && (
        <section className="ll-stack-s" aria-labelledby="media-parts">
          <h2 id="media-parts">{t(`media.parts.${opened.item.kind}`, { count: opened.parts.length })}</h2>
          <ol className="media-parts">
            {list.map((p, i) => (
              <li key={p.url} data-on={mine?.part === i || undefined}>
                <button type="button" aria-current={mine?.part === i || undefined} onClick={() => play(opened, i)}><Play size={18} aria-hidden /><span>{p.title}</span>{p.seconds ? <span className="media-parts__time">{digits(p.seconds)}</span> : null}</button>
              </li>
            ))}
          </ol>
          {!all && opened.parts.length > 12 && <div><Button onClick={() => setAll(true)}>{t('media.showAll', { count: opened.parts.length })}</Button></div>}
        </section>
      )}
    </div>
  );
}
