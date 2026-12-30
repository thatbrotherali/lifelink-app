import { useSearchParams } from 'react-router';
import { useT } from '@/core';
import { Button, ListRow, PageHeader } from '@/ui';
import { Tv } from 'lucide-react';
import { search } from '../libraries';
import { ICONS, OfflineNote, OpenLibraries, Tiles, useAnswer, useLibraries } from '../parts/bits';
import { KINDS, type Kind } from '../types';
import { SearchBox } from './FrontPage';
import '../media.css';

/** Every library answers for itself, so a slow one never holds up the others. */
export default function SearchPage() {
  const t = useT();
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') ?? '').slice(0, 120);
  const only = KINDS.find((k) => k === params.get('kind'));
  const { ready, open, agree } = useLibraries();
  const choose = (kind?: Kind) => setParams({ q, ...(kind && { kind }) }, { replace: true });
  return (
    <>
      <PageHeader title={t('media.results')} back={{ to: only ? `/media/${only}` : '/media', label: t(only ? `media.kind.${only}` : 'media.name') }} />
      <div className="ll-stack media">
        <OfflineNote />
        <SearchBox key={q} was={q} />
        <div className="media-chips" role="group" aria-label={t('media.kinds')}>
          <Button aria-pressed={!only} onClick={() => choose()}>{t('media.all')}</Button>
          {KINDS.map((k) => <Button key={k} icon={ICONS[k]} aria-pressed={only === k} onClick={() => choose(k)}>{t(`media.kind.${k}`)}</Button>)}
        </div>
        {ready && !open && <OpenLibraries onAgree={agree} />}
        {open && q && (only ? [only] : KINDS).map((k) => <Results key={k} kind={k} q={q} all={only === k} onMore={() => choose(k)} />)}
        <ul className="ll-list media-list"><ListRow icon={Tv} tint="enjoy-soft" title={t('media.results.newer')} detail={t('media.results.newer.detail')} to="/media/services" /></ul>
      </div>
    </>
  );
}

function Results({ kind, q, all, onMore }: { kind: Kind; q: string; all: boolean; onMore: () => void }) {
  const t = useT();
  const [answer, again] = useAnswer(`${kind}|${q}`, () => search(kind, q, undefined, all ? 48 : 12));
  const none = answer.is === 'here' && !answer.items.length;
  return (
    <section className="ll-stack-s" aria-labelledby={`found-${kind}`}>
      <div className="media-head">
        <h2 id={`found-${kind}`}>{t(`media.kind.${kind}`)}</h2>
        {!all && answer.is === 'here' && answer.items.length > 5 && <Button variant="quiet" onClick={onMore} aria-label={t('media.moreOf', { kind: t(`media.kind.${kind}`) })}>{t('media.more')}</Button>}
      </div>
      {none ? <p className="ll-muted">{t('media.nothing')}</p> : <Tiles answer={answer} again={again} wrap={all} />}
    </section>
  );
}
