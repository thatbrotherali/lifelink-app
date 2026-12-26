import { Download, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useT } from '@/core';
import { useOnline } from '@/platform';
import { Banner, Button, Card } from '@/ui';
import { megabytes } from '../format';
import links from '../links.json';
import { artist, writer, type Track } from '../music/catalogue';
import { availability, canSave, checkAvailability, readSaved, removeSaved, saved, saveProblem, saveTracks, saving, stopSaving } from '../music/saved';
import { useValue } from '../observable';
import { OutLinks } from './OutLinks';

/** What can be played now. `unknown` is while it is being looked up. */
export function useMusic() {
  const online = useOnline();
  const state = useValue(availability);
  const kept = useValue(saved);
  useEffect(() => {
    void checkAvailability();
    void readSaved().catch(() => saved.set(new Map()));
  }, [online]);
  return {
    state,
    saved: kept,
    playable: (t: Track) => kept?.has(t.id) || state === 'here' || state === 'checking',
  };
}

/** Says plainly why music is not here, if it is not. */
export function MusicNotice() {
  const t = useT();
  const { state, saved: kept } = useMusic();
  if (state === 'missing') return <Banner tone="warn" title={t('create.music.missing')} live><p>{t('create.music.missingDetail')}</p></Banner>;
  if (state === 'offline') return <Banner live>{kept?.size ? t('create.music.offline') : t('create.music.offlineNone')}</Banner>;
  return null;
}

/** Save one track or a whole album for listening offline, with sizes, progress and removal. */
export function SaveOffline({ tracks, whole }: { tracks: Track[]; whole?: boolean }) {
  const t = useT();
  const { state, saved: kept } = useMusic();
  const work = useValue(saving);
  const problem = useValue(saveProblem);
  if (!kept || !canSave()) return null;
  const have = tracks.filter((x) => kept.has(x.id));
  const left = tracks.filter((x) => !kept.has(x.id));
  const mine = work && tracks.some((x) => x.id === work.track.id);
  const size = (list: Track[]) => megabytes(list.reduce((n, x) => n + (kept.get(x.id) ?? x.bytes), 0));
  return (
    <div className="ll-stack-s">
      {mine ? (
        <div className="create-saving">
          <div className="ll-stack-s">
            <label htmlFor="create-saving">{t('create.save.saving', { title: work.track.title })}</label>
            <progress id="create-saving" max={work.track.bytes} value={work.done} />
            {work.waiting > 0 && <span className="ll-muted ll-small">{t('create.save.waiting', { count: work.waiting })}</span>}
          </div>
          <Button onClick={stopSaving}>{t('create.save.stop')}</Button>
        </div>
      ) : (
        <div className="ll-row">
          {left.length > 0 && (
            <Button icon={Download} disabled={state !== 'here' || !!work} onClick={() => void saveTracks(left)}>
              {whole ? t(have.length ? 'create.save.rest' : 'create.save.album', { size: size(left) }) : t('create.save.track', { size: size(left) })}
            </Button>
          )}
          {have.length > 0 && (
            <Button icon={Trash2} variant="quiet" onClick={() => void removeSaved(have)}>{t(whole ? 'create.save.removeAlbum' : 'create.save.remove', { size: size(have) })}</Button>
          )}
        </div>
      )}
      <p className="ll-muted ll-small" role="status">
        {whole ? t('create.save.count', { done: have.length, total: tracks.length }) : have.length ? t('create.save.done') : t('create.save.notDone')}
      </p>
      {problem && !work && <Banner tone="warn" live>{t(`create.save.problem.${problem}`)}</Banner>}
    </div>
  );
}

export function Credits() {
  const t = useT();
  return (
    <Card title={t('create.rights.title')}>
      <div className="ll-stack-s">
        <p>{t('create.rights.credit', { artist, writer })}</p>
        <p>{t('create.rights.free')}</p>
        <p>{t('create.rights.licence')}</p>
        <OutLinks links={[{ ...links.music, label: t('create.rights.ask') }]} />
      </div>
    </Card>
  );
}
