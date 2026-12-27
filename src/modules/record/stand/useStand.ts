import { memberPlace, useStore } from '@/core';
import { EMPTY, kept, sorted, stand, type Kept } from './dues';

/** Everything the pages here show, from what is on this device. */
export function useStand() {
  const [s, k, p] = [useStore(stand), useStore(kept), useStore(memberPlace)];
  const me = s.entries.find((e) => e.key === 'me')?.value;
  const where = p.entries.find((e) => e.key === 'now')?.value;
  const marks: Record<string, Kept | undefined> = Object.fromEntries(k.entries.map((e) => [e.key, e.value]));
  return { ready: [s, k, p].every((x) => x.status !== 'loading'), started: !!me, me: me ?? EMPTY, where, marks, dues: sorted(me ?? EMPTY, where, marks) };
}
export const countryName = (iso: string): string => {
  try { return new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'region' }).of(iso) ?? iso; } catch { return iso; }
};
