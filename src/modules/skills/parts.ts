import { formatDate, useStore, useT } from '@/core';
import { held, stateOf } from './data';

export const dayText = (d: string) => formatDate(new Date(`${d}T00:00`), { dateStyle: 'medium' });
export function useHeld() {
  const { entries } = useStore(held);
  return (id: string) => entries.find((x) => x.key === id)?.value;
}
export function useStateText() {
  const t = useT();
  const mine = useHeld();
  return (id: string) => {
    const h = mine(id);
    const s = stateOf(h);
    return s === 'soon' ? t('skills.state.soon', { date: dayText(h!.until!) }) : s === 'current' ? (h!.until ? t('skills.state.current', { date: dayText(h!.until) }) : t('skills.state.current.open')) : t(`skills.state.${s}`);
  };
}
