import { getStore } from '@/core';

/** Someone who sat beside the member. It is a note of what happened, not a key: a helper gets no access of their own. */
export interface Help { name: string; from?: string; what: string[]; start: string; end?: string; note?: string }
export const helpers = getStore<Help>('record', 'helpers');
/** What people do together, and where. Nothing that shows the diary, messages or SOS details. */
export const TOGETHER: Record<string, string> = {
  settings: '/me/settings', place: '/services/place', sos: '/safety', stand: '/record/stand', due: '/record/due', papers: '/services/topic/documents',
};
