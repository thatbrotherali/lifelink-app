import { useEffect, useState } from 'react';
import { useStore } from '@/core';
import { guess, loadPlace, place, type Place, type Where } from '../places';

/** The place the member chose, or a guess that says it is one. */
export function useWhere(): { status: 'loading' | 'ready'; where?: Where; guessed: boolean } {
  const { status, entries } = useStore(place);
  const chosen = entries.find((e) => e.key === 'now')?.value;
  const [guessedPlace] = useState(() => guess());
  return { status: status === 'loading' ? 'loading' : 'ready', where: chosen ?? guessedPlace, guessed: !chosen };
}
/** Without a place, what works worldwide. */
export function usePlace(where: Where | undefined): Place | undefined | 'failed' {
  const [found, setFound] = useState<Place | 'failed'>();
  const [country, region] = [where?.country ?? '', where?.region];
  useEffect(() => {
    let current = true;
    loadPlace({ country, region }).then((p) => current && setFound(p), () => current && setFound('failed'));
    return () => { current = false; };
  }, [country, region]);
  return found;
}
