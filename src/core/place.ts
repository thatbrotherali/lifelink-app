import { getStore } from './storage';

export interface Where { country: string; region?: string }
/** The place the member chose under Government. Declared and explained there; other parts only read it, to show what is near. */
export const memberPlace = getStore<Where>('services', 'place');
