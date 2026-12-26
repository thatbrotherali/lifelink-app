import { Download, ListChecks, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatDate, useStore, useT } from '@/core';
import { platform } from '@/platform';
import { Button, ButtonLink, Card, Dialog, EmptyState, ListRow, PageHeader, Tag, useToast } from '@/ui';
import { kindText, scoreText, seconds } from '../parts/text';
import { dayOf } from '../random';
import { bestOf, runs, sameKind } from '../results';
import { GAMES, type Run } from '../types';
import '../../learn.css';
import '../games.css';

const PAGE = 20;

export default function ResultsPage() {
  const t = useT();
  const toast = useToast();
  const { status, entries } = useStore(runs);
  const [shown, setShown] = useState(PAGE);
  const [deleting, setDeleting] = useState(false);
  const newest = [...entries].reverse();
  const all = entries.map((e) => e.value);

  const saveCopy = async () => {
    try {
      const data = JSON.stringify({ format: 'lifelink-game-results', version: 1, runs: all }, null, 2);
      await platform.files.save(`lifelink-games-${dayOf(new Date())}.json`, new Blob([data], { type: 'application/json' }));
    } catch {
      toast(t('learn.games.copy.failed'));
    }
  };
  const deleteAll = async () => {
    setDeleting(false);
    try {
      await runs.clear();
      toast(t('learn.games.deleted'));
    } catch {
      toast(t('learn.games.delete.failed'));
    }
  };
  const end = (r: Run) => (
    <>
      {r.interrupted && <Tag>{t('learn.games.interrupted')}</Tag>}
      <span className="learn-g-score">{scoreText(t, r)}</span>
    </>
  );
  const time = (r: Run) => (r.averageMs === undefined ? '' : t('learn.games.average.each', { time: seconds(t, r.averageMs) }));

  return (
    <>
      <PageHeader title={t('learn.games.results')} intro={t('learn.games.results.intro')} back={{ to: '/learn/games', label: t('learn.games.name') }} />
      {status === 'error' && <p>{t('learn.games.results.failed')}</p>}
      {status === 'ready' && entries.length === 0 && (
        <EmptyState icon={ListChecks} title={t('learn.games.results.empty')} action={<ButtonLink to="/learn/games">{t('learn.games.choose')}</ButtonLink>}>
          <p>{t('learn.games.results.empty.body')}</p>
        </EmptyState>
      )}
      {entries.length > 0 && (
        <div className="learn-g-results">
          <Card title={t('learn.games.bests')} flush className="learn-files">
            {GAMES.map((game) => {
              const kinds = all.filter((r, i) => r.game === game && all.findIndex((x) => sameKind(x, r)) === i);
              const bests = kinds.map((k) => bestOf(all.filter((r) => sameKind(r, k)))).filter((r) => r !== undefined);
              return bests.length > 0 && (
                <div key={game} className="learn-g-bests">
                  <h3>{t(`learn.games.${game}`)}</h3>
                  <ul className="ll-list">
                    {/* The mode, not the puzzle number: a best is compared across days. */}
                    {bests.map((r) => <ListRow key={r.mode + r.way} title={kindText(t, { ...r, day: undefined })} detail={[formatDate(r.at), time(r)].filter(Boolean).join(', ')} end={end(r)} />)}
                  </ul>
                </div>
              );
            })}
          </Card>
          <Card title={t('learn.games.past')} flush className="learn-files">
            <ul className="ll-list">
              {newest.slice(0, shown).map(({ key, value: r }) => (
                <ListRow
                  key={key}
                  title={t('learn.games.past.title', { game: t(`learn.games.${r.game}`), kind: kindText(t, r) })}
                  detail={[formatDate(r.at, { dateStyle: 'medium', timeStyle: 'short' }), time(r)].filter(Boolean).join(', ')}
                  end={end(r)}
                />
              ))}
            </ul>
            {newest.length > shown && <Button variant="quiet" full onClick={() => setShown(shown + PAGE)}>{t('learn.games.past.more')}</Button>}
          </Card>
          <div className="ll-row learn-g-results__keep">
            <Button icon={Download} onClick={() => void saveCopy()}>{t('learn.games.copy')}</Button>
            <Button variant="danger" icon={Trash2} onClick={() => setDeleting(true)}>{t('learn.games.delete')}</Button>
          </div>
        </div>
      )}
      {deleting && (
        <Dialog
          title={t('learn.games.delete.title')}
          onClose={() => setDeleting(false)}
          actions={
            <>
              <Button onClick={() => setDeleting(false)}>{t('common.cancel')}</Button>
              <Button variant="danger" onClick={() => void deleteAll()}>{t('learn.games.delete.yes')}</Button>
            </>
          }
        >
          <p>{t('learn.games.delete.body', { count: entries.length })}</p>
        </Dialog>
      )}
    </>
  );
}
