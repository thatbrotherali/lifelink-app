import { getStore, isoDay, type Fit } from '@/core';

/** The answer and its day. What the member ticked on the way there is never kept, not even here. */
export const fit = getStore<Fit>('skills', 'fit');
const KEY = 'week';
export const lastFit = () => fit.get(KEY);
export const answerFit = (answer: Fit['answer']) => fit.put(KEY, { day: isoDay(), answer });
export const ASKS = ['stomach', 'fever', 'tired', 'hurt', 'medicine', 'heavy'] as const;
