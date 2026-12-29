import { useEffect, useState } from 'react';
import { readyNow, stillNeeded, type Fit, type Held } from '@/core';
import { certificate, jobs, type Job } from './town';

export interface Standing { held: Held[]; fit?: Fit }
/** What the member holds, and their answer for this week. Undefined while it is being read. */
export function useReady(): Standing | undefined {
  const [now, setNow] = useState<Standing>();
  useEffect(() => { let on = true; void readyNow().then((r) => { if (on) setNow(r); }); return () => { on = false; }; }, []);
  return now;
}
export const missingFor = (job: Job, s: Standing) => stillNeeded(job.requires, s.held);
export const openJobs = (s: Standing) => jobs.filter((j) => !missingFor(j, s).length);
export const nameOf = (any: string[], or: string) => any.map((id) => certificate(id).name).join(` ${or} `);
/** What the body has to be able to do that day, for work where getting it wrong hurts someone. Never a diagnosis. */
export const bodyNote = (j: Job): string => ['kitchen-hand', 'community-cook', 'food-packer-driver'].includes(j.id) ? 'food' : ['Health', 'Social care'].includes(j.domain) || j.domain === 'Education' ? 'care' : j.domain === 'Transport' ? 'drive' : ['Environment', 'Agriculture and food', 'Utilities and infrastructure'].includes(j.domain) ? 'outside' : 'any';
