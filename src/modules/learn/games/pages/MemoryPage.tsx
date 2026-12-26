import { useT } from '@/core';
import { GamePage, type GameInfo } from '../parts/GamePage';
import { ItemTile, MemoryPlay } from '../parts/MemoryPlay';
import type { Way } from '../types';

const info: GameInfo = { game: 'memory', modes: ['daily', 'practice', 'endless'], ways: ['timed', 'relaxed'], Play: MemoryPlay, HowTo };

export default function MemoryPage() {
  return <GamePage info={info} />;
}

function HowTo({ way }: { way: Way }) {
  const t = useT();
  return (
    <>
      <p>{t('learn.games.memory.how')}</p>
      <ul className="learn-g-tiles">
        {['K', '7', 'star'].map((item) => <li key={item} className="learn-g-item"><ItemTile item={item} /></li>)}
      </ul>
      <p>{t('learn.games.memory.how.levels')}</p>
      <p>{t(way === 'timed' ? 'learn.games.memory.reader.timed' : 'learn.games.memory.reader.relaxed')}</p>
    </>
  );
}
