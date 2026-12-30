import { CalendarHeart } from 'lucide-react';
import { useState } from 'react';
import { formatDate, useStore, useT } from '@/core';
import { Button, EmptyState, PageHeader, Select } from '@/ui';
import { MomentCard } from '../parts/Card';
import { moments } from '../store';
import '../moments.css';

/** Looked at only when the member chooses. LifeLink never brings a memory up by itself. */
export default function MemoriesPage() {
  const t = useT();
  const { status, entries } = useStore(moments);
  const [now] = useState(() => new Date());
  const all = entries.map((e) => e.value).filter((m) => !m.noMemory && !m.demo).sort((a, b) => b.copy.at.localeCompare(a.copy.at));
  const day = all.filter((m) => { const d = new Date(m.copy.at); return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() < now.getFullYear(); });
  const months = [...new Set(all.map((m) => m.copy.at.slice(0, 7)))];
  const [month, setMonth] = useState('');
  const shown = month ? all.filter((m) => m.copy.at.startsWith(month)) : day;
  return (
    <>
      <PageHeader title={t('moments.memories')} intro={t('moments.memories.intro')} back={{ to: '/moments', label: t('moments.name') }} />
      <div className="ll-stack ll-measure">
        {status === 'ready' && !all.length ? <EmptyState icon={CalendarHeart} title={t('moments.memories.none')}><p>{t('moments.memories.none.body')}</p></EmptyState> : (
          <>
            <Select label={t('moments.memories.month')} value={month} onChange={(e) => setMonth(e.target.value)} options={[{ value: '', label: t('moments.memories.day') }, ...months.map((x) => ({ value: x, label: formatDate(new Date(`${x}-15T12:00:00`), { month: 'long', year: 'numeric' }) }))]} />
            {!shown.length && <p>{t('moments.memories.quiet')}</p>}
            {shown.map((m) => (
              <div key={m.copy.id} className="ll-stack-s">
                <MomentCard moment={m} replies={0} />
                <div><Button variant="quiet" onClick={() => void moments.put(m.copy.id, { ...m, noMemory: true })}>{t('moments.memories.hide')}</Button></div>
              </div>
            ))}
          </>
        )}
      </div>
    </>
  );
}
