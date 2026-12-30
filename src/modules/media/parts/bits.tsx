import { AudioLines, BookOpen, Clapperboard, ExternalLink, Image, Library, Mic, Music, Pause, Play, Radio, Rocket, WifiOff } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router';
import { useStore, useT } from '@/core';
import { useOnline } from '@/platform';
import { Banner, Button, LeaveDialog, type IconType } from '@/ui';
import { nameOf, sources } from '../libraries';
import { clock, now, pause, resume } from '../player';
import { prefs } from '../store';
import { pathOf, type Item, type Kind } from '../types';

export const ICONS: Record<Kind, IconType> = { film: Clapperboard, music: Music, radio: Radio, podcast: Mic, audiobook: AudioLines, book: BookOpen, picture: Image, space: Rocket };
export const TINTS = { film: 'people-soft', music: 'enjoy-soft', radio: 'health-soft', podcast: 'news-soft', audiobook: 'learn-soft', book: 'works-soft', picture: 'help-soft', space: 'people-soft' } as const;
export const useNow = () => useSyncExternalStore(now.subscribe, now.get);
export const useClock = () => useSyncExternalStore(clock.subscribe, clock.get);

export function spoken(t: ReturnType<typeof useT>, seconds: number): string {
  const m = Math.max(1, Math.round(seconds / 60));
  return m < 60 ? t('media.minutes', { count: m }) : t('media.hours', { hours: Math.floor(m / 60), minutes: m % 60 });
}
export const digits = (s: number) => {
  const n = Math.max(0, Math.floor(s));
  const two = (x: number) => String(x).padStart(2, '0');
  return n >= 3600 ? `${Math.floor(n / 3600)}:${two(Math.floor(n / 60) % 60)}:${two(n % 60)}` : `${Math.floor(n / 60)}:${two(n % 60)}`;
};

/** The libraries learn an internet address and the words looked for. So the member hears that once, before the first time. */
export function useLibraries(): { ready: boolean; open: boolean; agree: () => void } {
  const { status, entries } = useStore(prefs);
  return { ready: status === 'ready', open: entries.some((e) => e.key === 'libraries' && e.value), agree: () => void prefs.put('libraries', true).catch(() => undefined) };
}
export function OpenLibraries({ onAgree }: { onAgree: () => void }) {
  const t = useT();
  return (
    <section className="media-open" aria-labelledby="media-open">
      <Library size={28} aria-hidden />
      <h2 id="media-open">{t('media.open.title')}</h2>
      <p>{t('media.open.body')}</p>
      <ul>{sources.map((s) => <li key={s}>{nameOf(s)}</li>)}</ul>
      <Button variant="primary" onClick={onAgree}>{t('media.open.yes')}</Button>
      <p className="ll-muted ll-small">{t('media.open.note')}</p>
    </section>
  );
}

function Picture({ item }: { item: Item }) {
  const [gone, setGone] = useState(false);
  const Icon = ICONS[item.kind];
  return item.image && !gone
    ? <img src={item.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setGone(true)} />
    : <span className="media-blank" data-hue={[...item.title].reduce((a, c) => a + c.codePointAt(0)!, 0) % 5}><Icon size={34} aria-hidden /></span>;
}
export function Cover({ item }: { item: Item }) {
  return <span className="media-cover" data-kind={item.kind}><Picture key={item.image} item={item} /></span>;
}
export function Tile({ item }: { item: Item }) {
  const t = useT();
  return (
    <li>
      <Link to={pathOf(item)} className="media-tile">
        <Cover item={item} />
        <strong>{item.title || t(`media.kind.${item.kind}.one`)}</strong>
        <span>{item.opens ? t('media.opensIn', { name: item.opens.name }) : [item.maker, item.year].filter(Boolean).join(', ')}</span>
      </Link>
    </li>
  );
}
export type Answer = { is: 'waiting' } | { is: 'failed' } | { is: 'here'; items: Item[] };
/** Asks once for each `key`. */
export function useAnswer(key: string | undefined, ask: () => Promise<Item[]>): [Answer, () => void] {
  const [round, setRound] = useState(0);
  const [got, setGot] = useState<{ key: string; answer: Answer }>();
  const id = key && `${key}#${round}`;
  useEffect(() => {
    if (!id) return;
    let current = true;
    ask().then((items) => current && setGot({ key: id, answer: { is: 'here', items } }), () => current && setGot({ key: id, answer: { is: 'failed' } }));
    return () => {
      current = false;
    };
    // `ask` belongs to `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return [got && got.key === id ? got.answer : { is: 'waiting' }, () => setRound((n) => n + 1)];
}
export function Tiles({ answer, again, wrap }: { answer: Answer; again: () => void; wrap?: boolean }) {
  const t = useT();
  const online = useOnline();
  if (answer.is === 'failed') return <Banner tone="warn"><p>{t(online ? 'media.noAnswer' : 'media.offline')}</p><Button onClick={again}>{t('media.again')}</Button></Banner>;
  if (answer.is === 'waiting') return <ul className="media-tiles" data-wrap={wrap || undefined} aria-busy="true" aria-label={t('media.looking')}>{[1, 2, 3, 4].map((n) => <li key={n}><span className="media-tile media-tile--wait"><span className="media-cover" /></span></li>)}</ul>;
  return <ul className="media-tiles" data-wrap={wrap || undefined}>{answer.items.map((i) => <Tile key={`${i.source}:${i.id}`} item={i} />)}</ul>;
}

export function PlayToggle({ small }: { small?: boolean }) {
  const t = useT();
  const n = useNow();
  if (!n) return null;
  const on = n.status === 'playing' || n.status === 'loading';
  const Icon = on ? Pause : Play;
  return <button type="button" className={small ? 'media-play media-play--small' : 'media-play'} data-wait={n.status === 'loading' || undefined} aria-label={t(on ? 'media.pause' : 'media.play')} onClick={on ? pause : resume}><Icon aria-hidden fill="currentColor" /></button>;
}
export function GoOut({ url, name, label, primary }: { url: string; name: string; label: string; primary?: boolean }) {
  const [going, setGoing] = useState(false);
  return (
    <>
      <Button icon={ExternalLink} variant={primary ? 'primary' : 'secondary'} onClick={() => setGoing(true)}>{label}</Button>
      {going && <LeaveDialog url={url} provider={name} onClose={() => setGoing(false)} />}
    </>
  );
}
export function OfflineNote() {
  const t = useT();
  return useOnline() ? null : <p className="media-offline"><WifiOff size={18} aria-hidden />{t('media.offline')}</p>;
}
