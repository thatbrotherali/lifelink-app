import { Eye, Info, Moon, Pill, Printer, Wind } from 'lucide-react';
import { useRef, useState } from 'react';
import { useStore, useT, useVaultStatus } from '@/core';
import { Banner, Card, ListRow, PageHeader, VaultGate } from '@/ui';
import { byDay, entries } from '../journal';
import { DayForm } from '../parts/DayForm';
import { LookBack } from '../parts/LookBack';
import { Support } from '../parts/Support';
import { useToday } from '../parts/useToday';
import type { Day } from '../types';
import '../wellbeing.css';

const TOOLS = [['breathing', Wind, 'people-soft'], ['grounding', Eye, 'learn-soft'], ['evening', Moon, 'news-soft'], ['health', Pill, 'enjoy-soft'], ['summary', Printer, 'health-soft'], ['about', Info, 'people-soft']] as const;

export default function WellbeingPage() {
  const t = useT();
  const open = useVaultStatus() === 'unlocked';
  const today = useToday();
  const [day, setDay] = useState<Day>();
  const top = useRef<HTMLDivElement>(null);
  const shown = day ?? today;
  const go = (d: Day) => {
    setDay(d === today ? undefined : d);
    top.current?.scrollIntoView({ block: 'nearest' });
  };
  return (
    <>
      <PageHeader title={t('wellbeing.name')} intro={t('wellbeing.intro')} />
      <div className="wellbeing">
        <div className="wellbeing__journal ll-stack" ref={top}><VaultGate><Today day={shown} today={today} onDay={go} /></VaultGate></div>
        <div className="wellbeing__side">
          <Card flush>
            <h2 className="ll-visually-hidden">{t('wellbeing.tools')}</h2>
            <ul className="ll-list">
              {TOOLS.map(([id, icon, tint]) => <ListRow key={id} icon={icon} tint={tint} title={t(`wellbeing.${id}`)} detail={t(`wellbeing.${id}.row`)} to={`/wellbeing/${id}`} />)}
            </ul>
          </Card>
          <Support />
          <p className="ll-muted">{t('wellbeing.notMedical')}</p>
        </div>
        {open && <div className="wellbeing__back"><Back today={today} onDay={go} /></div>}
      </div>
    </>
  );
}

function Today({ day, today, onDay }: { day: Day; today: Day; onDay: (d: Day) => void }) {
  const t = useT();
  const { status, entries: list } = useStore(entries);
  if (status === 'loading') return <p>{t('common.loading')}</p>;
  if (status === 'error') return <Banner tone="danger">{t('wellbeing.readFailed')}</Banner>;
  return <DayForm key={day} day={day} today={today} saved={byDay(list).get(day)} onDay={onDay} />;
}
function Back({ today, onDay }: { today: Day; onDay: (d: Day) => void }) {
  const { status, entries: list } = useStore(entries);
  return status === 'ready' ? <LookBack all={byDay(list)} today={today} onDay={onDay} /> : null;
}
