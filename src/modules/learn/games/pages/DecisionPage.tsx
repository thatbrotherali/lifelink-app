import { useT } from '@/core';
import { DecisionPlay } from '../parts/DecisionPlay';
import { GamePage, type GameInfo } from '../parts/GamePage';
import { Picture } from '../parts/pictures';
import type { Way } from '../types';

const info: GameInfo = { game: 'decision', modes: ['daily', 'practice', 'short', 'long', 'endless'], ways: ['timed', 'relaxed'], Play: DecisionPlay, HowTo };

export default function DecisionPage() {
  return <GamePage info={info} />;
}

function HowTo({ way }: { way: Way }) {
  const t = useT();
  return (
    <>
      <p>{t('learn.games.decision.how')}</p>
      <figure className="learn-g-example">
        <div className="learn-g-tile"><Picture word="cow" label={t('learn.games.word.cow')} /></div>
        <figcaption>
          <strong>{t('learn.games.decision.example.sentence')}</strong>
          <span>{t('learn.games.decision.example.answer')}</span>
        </figcaption>
      </figure>
      {way === 'timed' && <p>{t('learn.games.decision.keys')}</p>}
      <p>{t(way === 'timed' ? 'learn.games.decision.reader.timed' : 'learn.games.decision.reader.relaxed')}</p>
    </>
  );
}
