import { useEffect, useState } from 'react';
import { recordFacts, useStore, type RecordFact } from '@/core';
import { checks, goals } from '../store';

/** Everything for the page. Asked again whenever the page is opened. */
export function useRecord() {
  const [facts, setFacts] = useState<RecordFact[]>();
  const [c, g] = [useStore(checks), useStore(goals)];
  useEffect(() => {
    let current = true;
    void recordFacts().then((f) => current && setFacts(f));
    return () => { current = false; };
  }, []);
  return { ready: facts !== undefined && c.status !== 'loading' && g.status !== 'loading', facts: facts ?? [], checks: c.entries.map((e) => e.value), goals: g.entries };
}
