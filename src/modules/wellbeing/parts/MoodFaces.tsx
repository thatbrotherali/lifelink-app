import { useId } from 'react';
import { useT } from '@/core';
import { MOODS, type Mood } from '../types';

const MOUTHS: Record<Mood, string> = {
  'very-low': 'M8 16.5c1-2 2.300-3 4-3s3 1 4 3', low: 'M8 16c1-1.300 2.300-1.800 4-1.800s3 .5 4 1.800', between: 'M8 15h8',
  good: 'M8 14.500c1 1.300 2.300 1.800 4 1.800s3-.5 4-1.800', 'very-good': 'M8 13.500c1 2.500 2.300 3.500 4 3.500s3-1 4-3.500z',
};

/** Five faces with their words. The word is the answer; the face only helps to find it. */
export function MoodFaces({ value, onChange }: { value?: Mood; onChange: (m: Mood) => void }) {
  const t = useT();
  const name = useId();
  return (
    <fieldset className="wellbeing-faces">
      <legend>{t('wellbeing.mood')}</legend>
      <div>
        {MOODS.map((m) => (
          <label key={m}>
            <input type="radio" name={name} checked={m === value} onChange={() => onChange(m)} />
            <span>
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d={`${MOUTHS[m]}M9 9.500v.1M15 9.500v.1`} /></svg>
              {t(`wellbeing.mood.${m}`)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
