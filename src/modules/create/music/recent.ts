/** The track the member last started, for "Pick up again" on Home. */
import { getStore } from '@/core';

export const recent = getStore<{ album: string; track: string }>('create', 'recent');
