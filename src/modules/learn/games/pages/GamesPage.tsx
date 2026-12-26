import { ExternalLink, Layers, ListChecks, Scale, Target } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { formatDate, useStore, useT } from '@/core';
import { Button, ListRow, PageHeader, type IconType } from '@/ui';
import { LeaveDialog } from '../../parts/LeaveDialog';
import originals from '../originals.json';
import { scoreText } from '../parts/text';
import { dayOf, puzzleNumber } from '../random';
import { dailyOf, runs } from '../results';
import { GAMES, type GameId } from '../types';
import '../../learn.css';
import '../games.css';

const icons: Record<GameId, IconType> = { decision: Scale, memory: Layers, focus: Target };

export default function GamesPage() {
  const t = useT();
  const all = useStore(runs).entries.map((e) => e.value);
  const [leaving, setLeaving] = useState(false);
  const now = new Date();
  return (
    <>
      <PageHeader title={t('learn.games.name')} intro={t('learn.games.intro')} back={{ to: '/learn', label: t('learn.name') }} />
      <div className="learn-g-hub">
        <ul className="learn-g-games">
          {GAMES.map((game) => {
            const Icon = icons[game];
            const today = dailyOf(all, game, dayOf(now));
            return (
              <li key={game}>
                <Link to={`/learn/games/${game}`} className="ll-card">
                  <span className="ll-icon-ring"><Icon size={22} aria-hidden /></span>
                  <h2>{t(`learn.games.${game}`)}</h2>
                  <p>{t(`learn.games.${game}.intro`)}</p>
                  <p className="ll-muted ll-small">{t(`learn.games.${game}.practises`)}</p>
                  {today && <p className="learn-g-today">{t('learn.games.today', { score: scoreText(t, today) })}</p>}
                </Link>
              </li>
            );
          })}
        </ul>
        <section className="ll-stack-s">
          <h2>{t('learn.games.daily.title')}</h2>
          <p>{t('learn.games.daily.body', { n: puzzleNumber(dayOf(now)), date: formatDate(now) })}</p>
          <ul className="ll-list ll-card ll-card--flush learn-g-row">
            <ListRow icon={ListChecks} title={t('learn.games.results')} detail={t('learn.games.results.detail')} to="/learn/games/results" />
          </ul>
        </section>
        <section className="ll-stack-s">
          <h2>{t('learn.games.about')}</h2>
          <p>{t('learn.games.honest')}</p>
          <p>{t('learn.games.credit')}</p>
          <div><Button icon={ExternalLink} onClick={() => setLeaving(true)}>{t('learn.games.originals')}</Button></div>
          <p className="ll-muted ll-small">{t('learn.games.originals.note')}</p>
        </section>
      </div>
      {leaving && <LeaveDialog url={originals.url} provider={originals.name} onClose={() => setLeaving(false)} />}
    </>
  );
}

