import { Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useT } from '@/core';
import { Banner, Button } from '@/ui';
import { FocusPlay, Sign } from '../parts/FocusPlay';
import { GamePage, type GameInfo } from '../parts/GamePage';
import { playSign, startSound } from '../sound';
import type { Way } from '../types';

const info: GameInfo = { game: 'focus', modes: ['daily', 'practice', 'endless'], ways: ['timed', 'relaxed', 'sound'], Play: FocusPlay, HowTo };

export default function FocusPage() {
  return <GamePage info={info} />;
}

function HowTo({ way }: { way: Way }) {
  const t = useT();
  const [silent, setSilent] = useState(false);
  const hear = async (circled: boolean) => setSilent(!(await startSound()) || playSign(circled) === undefined);
  return (
    <>
      <p>{t(`learn.games.focus.how.${way}`)}</p>
      {way === 'sound' ? (
        <>
          <div className="ll-row">
            <Button icon={Volume2} onClick={() => void hear(false)}>{t('learn.games.focus.hear.press')}</Button>
            <Button icon={Volume2} onClick={() => void hear(true)}>{t('learn.games.focus.hear.hold')}</Button>
          </div>
          {silent && <Banner tone="warn" live>{t('learn.games.noSound')}</Banner>}
          <p>{t('learn.games.focus.delay')}</p>
        </>
      ) : (
        <div className="learn-g-signs">
          <figure><Sign circled={false} /><figcaption>{t('learn.games.focus.example.plus')}</figcaption></figure>
          <figure><Sign circled /><figcaption>{t('learn.games.focus.example.circled')}</figcaption></figure>
        </div>
      )}
      {way !== 'relaxed' && <p>{t('learn.games.focus.keys')}</p>}
      <p>{t(`learn.games.focus.reader.${way}`)}</p>
    </>
  );
}
