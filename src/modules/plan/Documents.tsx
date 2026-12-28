import { ExternalLink } from 'lucide-react';
import { useT } from '@/core';
import documents from './documents.json';

export { documents };
type Doc = (typeof documents.start)[number];
/** At a calm reading pace, to the nearest whole five above ten. */
const minutes = (words: number) => { const m = Math.max(1, Math.round(words / 200)); return m > 10 ? Math.round(m / 5) * 5 : m; };

export function Documents({ list }: { list: Doc[] }) {
  const t = useT();
  return (
    <ul className="plan-docs">
      {list.map((d) => <li key={d.url}><a href={d.url} target="_blank" rel="noreferrer"><span><strong>{d.title}</strong><span>{t('plan.read.minutes', { minutes: minutes(d.words) })}</span></span><ExternalLink size={18} aria-hidden /></a></li>)}
    </ul>
  );
}
