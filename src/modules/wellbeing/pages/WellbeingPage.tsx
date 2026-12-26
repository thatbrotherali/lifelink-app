import { ClipboardList, Eye, Info, Moon, Printer, Wind } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore, useT } from '@/core';
import { Banner, Card, ListRow, PageHeader, VaultGate } from '@/ui';
import { byDay, entries } from '../journal';
import { DayForm } from '../parts/DayForm';
import { LookBack } from '../parts/LookBack';
import { Support } from '../parts/Support';
import { useToday } from '../parts/useToday';
import type { Day } from '../types';
import '../wellbeing.css';

export default function WellbeingPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('wellbeing.name')} intro={t('wellbeing.intro')} />
      <div className="wellbeing">
        <div className="wellbeing__journal"><VaultGate><Journal /></VaultGate></div>
        <div className="wellbeing__side">
          <Support />
          <Card flush title={undefined}>
            <ul className="ll-list">
              <ListRow icon={Wind} title={t('wellbeing.breathing')} detail={t('wellbeing.breathing.row')} to="/wellbeing/breathing" />
              <ListRow icon={Eye} title={t('wellbeing.grounding')} detail={t('wellbeing.grounding.row')} to="/wellbeing/grounding" />
              <ListRow icon={Moon} title={t('wellbeing.evening')} detail={t('wellbeing.evening.row')} to="/wellbeing/evening" />
              <ListRow icon={ClipboardList} title={t('wellbeing.health')} detail={t('wellbeing.health.row')} to="/wellbeing/health" />
              <ListRow icon={Printer} title={t('wellbeing.summary')} detail={t('wellbeing.summary.row')} to="/wellbeing/summary" />
              <ListRow icon={Info} title={t('wellbeing.about')} detail={t('wellbeing.about.row')} to="/wellbeing/about" />
            </ul>
          </Card>
          <p className="ll-muted">{t('wellbeing.notMedical')}</p>
        </div>
      </div>
    </>
  );
}

function Journal() {
  const t = useT();
  const today = useToday();
  const { status, entries: list } = useStore(entries);
  const [day, setDay] = useState<Day>();
  const top = useRef<HTMLDivElement>(null);
  if (status === 'loading') return <p>{t('common.loading')}</p>;
  if (status === 'error') return <Banner tone="danger">{t('wellbeing.readFailed')}</Banner>;
  const all = byDay(list);
  const shown = day ?? today;
  const open = (d: Day) => {
    setDay(d === today ? undefined : d);
    top.current?.scrollIntoView({ block: 'nearest' });
  };
  return (
    <div className="ll-stack" ref={top}>
      <DayForm key={shown} day={shown} today={today} saved={all.get(shown)} onDay={open} />
      <LookBack all={all} today={today} onDay={open} />
    </div>
  );
}
