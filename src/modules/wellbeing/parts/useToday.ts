import { useEffect, useState } from 'react';
import { dayOf } from '../journal';
import type { Day } from '../types';

/** Follows the clock past midnight while the page stays open. */
export function useToday(): Day {
  const [today, setToday] = useState(() => dayOf(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setToday(dayOf(new Date())), 60_000);
    return () => clearInterval(timer);
  }, []);
  return today;
}
