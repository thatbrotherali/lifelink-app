import { Eye, HeartPulse, Info, Moon, Pill, Printer, Route, Wind } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStore, useT, useVaultStatus } from '@/core';
import { Banner, Card, Choice, ListRow, PageHeader, VaultGate } from '@/ui';
import { byDay, entries } from '../journal';
import { DayForm } from '../parts/DayForm';
import { FirstMood } from '../parts/FirstMood';
import { LookBack } from '../parts/LookBack';
import { MoodFaces } from '../parts/MoodFaces';
import { Support } from '../parts/Support';
import { useToday } from '../parts/useToday';
import type { Day, Mood } from '../types';
import '../wellbeing.css';

const CALM = [['breathing', Wind, 'people-soft'], ['grounding', Eye, 'learn-soft'], ['evening', Moon, 'news-soft']] as const;
const MORE = [['health', Pill, 'enjoy-soft'], ['summary', Printer, 'health-soft'], ['about', Info, 'people-soft']] as const;

export default function WellbeingPage() {
  const t = useT();
  const vault = useVaultStatus();
  const today = useToday();
  const [day, setDay] = useState<Day>();
  // Chosen while the private space was not open. Kept in memory only, until it can be written.
  const [waiting, setWaiting] = useState<Mood>();
  const [kept, setKept] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLParagraphElement>(null);
  // The passcode form is gone by now: take the member back to what they did.
  useEffect(() => { if (kept) { said.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); } }, [kept]);
  const shown = day ?? today;
  const go = (d: Day) => {
    setDay(d === today ? undefined : d);
    top.current?.scrollIntoView({ block: 'nearest' });
  };
  return (
    <>
      <PageHeader title={t('wellbeing.name')} />
      <div className="wellbeing">
        <div className="wellbeing__journal ll-stack" ref={top}>
          {kept && <p ref={said} tabIndex={-1} className="wellbeing-kept"><strong>{t('wellbeing.first.kept')}</strong></p>}
          {vault === 'unset' ? <FirstMood mood={waiting} onMood={setWaiting} /> : (
            <>
              {vault === 'locked' && (
                <Card title={t('wellbeing.today')}>
                  <div className="ll-stack">
                    <MoodFaces value={waiting} onChange={setWaiting} />
                    <p role="status" className="ll-muted">{waiting ? t('wellbeing.first.unlock', { mood: t(`wellbeing.mood.${waiting}`) }) : t('wellbeing.first.locked')}</p>
                  </div>
                </Card>
              )}
              <VaultGate>{waiting ? <Keep mood={waiting} day={today} onKept={() => { setWaiting(undefined); setKept(true); }} /> : <Today day={shown} today={today} onDay={go} />}</VaultGate>
            </>
          )}
        </div>
        <div className="wellbeing__side">
          <section aria-labelledby="wellbeing-calm" className="ll-stack-s">
            <h2 id="wellbeing-calm">{t('wellbeing.calm')}</h2>
            <ul className="ll-choices wellbeing-calm" data-large>
              {CALM.map(([id, icon, tint]) => <Choice key={id} icon={icon} tint={tint} title={t(`wellbeing.${id}`)} to={`/wellbeing/${id}`} />)}
            </ul>
          </section>
          <Support />
          <Card flush>
            <h2 className="ll-visually-hidden">{t('wellbeing.tools')}</h2>
            <ul className="ll-list">
              <ListRow icon={Route} tint="health" title={t('wellbeing.record')} detail={t('wellbeing.record.row')} to="/record/area/health" />
              <ListRow icon={HeartPulse} tint="works-soft" title={t('wellbeing.fit')} detail={t('wellbeing.fit.row')} to="/skills/fit" />
              {MORE.map(([id, icon, tint]) => <ListRow key={id} icon={icon} tint={tint} title={t(`wellbeing.${id}`)} detail={t(`wellbeing.${id}.row`)} to={`/wellbeing/${id}`} />)}
            </ul>
          </Card>
          <p className="ll-muted">{t('wellbeing.notMedical')}</p>
        </div>
        {vault === 'unlocked' && !waiting && <div className="wellbeing__back"><Back today={today} onDay={go} /></div>}
      </div>
    </>
  );
}

/** Writes the answer that was given before the private space was open, beside anything already there for today. */
function Keep({ mood, day, onKept }: { mood: Mood; day: Day; onKept: () => void }) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  const kept = useRef(onKept);
  kept.current = onKept;
  useEffect(() => {
    let current = true;
    entries.get(day).then((old) => entries.put(day, { ...old, mood, at: new Date().toISOString() })).then(() => current && kept.current(), () => current && setFailed(true));
    return () => { current = false; };
  }, [mood, day]);
  return failed ? <Banner tone="danger" live>{t('wellbeing.saveFailed')}</Banner> : <p>{t('common.loading')}</p>;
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
