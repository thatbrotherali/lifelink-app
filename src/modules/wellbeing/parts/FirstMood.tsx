import { useState } from 'react';
import { useT } from '@/core';
import { Button, Card, PasscodeForm } from '@/ui';
import type { Mood } from '../types';
import { MoodFaces } from './MoodFaces';

/** Before there is a passcode: one tap answers, and the page says what keeping it takes. Nothing is written until then. */
export function FirstMood({ mood, onMood }: { mood?: Mood; onMood: (m: Mood | undefined) => void }) {
  const t = useT();
  const [setting, setSetting] = useState(false);
  return (
    <Card title={t('wellbeing.today')}>
      <div className="ll-stack">
        <MoodFaces value={mood} onChange={onMood} />
        <div role="status">{!mood && <p className="ll-muted">{t('wellbeing.first.before')}</p>}{mood && !setting && <p>{t('wellbeing.first.after', { mood: t(`wellbeing.mood.${mood}`) })}</p>}</div>
        {mood && !setting && (
          <div className="ll-row">
            <Button variant="primary" onClick={() => setSetting(true)}>{t('vault.unset.action')}</Button>
            <Button variant="quiet" onClick={() => onMood(undefined)}>{t('wellbeing.first.not')}</Button>
          </div>
        )}
        {mood && setting && <PasscodeForm submitLabel={t('wellbeing.first.set')} onCancel={() => setSetting(false)} />}
      </div>
    </Card>
  );
}
