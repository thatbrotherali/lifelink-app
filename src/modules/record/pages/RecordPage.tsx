import { FileText, GraduationCap, Hammer, Heart, HandHelping, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import { RECORD_AREAS, useT, type RecordArea } from '@/core';
import { ButtonLink, Card, PageHeader, ListRow } from '@/ui';
import { RecordGate } from '../parts/RecordGate';
import { useRecord } from '../parts/useRecord';
import { doneIn, latest, nextIn, standing } from '../store';
import '../record.css';

const AREA_ICONS: Record<RecordArea, LucideIcon> = { health: Heart, learning: GraduationCap, safety: ShieldCheck, work: Hammer };

export default function RecordPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('record.name')} intro={t('record.intro')} />
      <RecordGate><Overview /></RecordGate>
    </>
  );
}

function Overview() {
  const t = useT();
  const r = useRecord();
  if (!r.ready) return <p>{t('common.loading')}</p>;
  const hours = r.facts.reduce((sum, f) => sum + (f.proof?.hours ?? 0), 0);
  const goals = r.goals.map((g) => g.value);
  return (
    <div className="ll-stack">
      <section className="record-take" aria-labelledby="record-stand">
        <UserRound size={30} aria-hidden />
        <div><h2 id="record-stand">{t('record.stand')}</h2><p>{t('record.stand.row')}</p></div>
        <div className="ll-row record-take__do"><ButtonLink to="/record/stand" variant="primary">{t('record.stand.open')}</ButtonLink><ButtonLink to="/record/due">{t('record.due')}</ButtonLink></div>
      </section>
      <section className="record-take record-take--quiet" aria-labelledby="record-take">
        <FileText size={30} aria-hidden />
        <div><h2 id="record-take">{t('record.cv')}</h2><p>{hours > 0 ? t('record.cv.hoursIn', { count: hours }) : t('record.cv.row')}</p></div>
        <ButtonLink to="/record/cv">{t('record.cv.see')}</ButtonLink>
      </section>
      <ul className="record-areas">
        {RECORD_AREAS.map((area) => {
          const Icon = AREA_ICONS[area];
          const { now } = latest(r.checks, area);
          const next = nextIn(area, r.checks, goals, r.facts);
          const done = doneIn(area, goals, r.facts);
          const known = !!now || goals.some((g) => g.area === area) || done.length > 0;
          return (
            <li key={area} data-part={area}>
              <div className="record-area__head"><Icon size={26} aria-hidden /><h2>{t(`record.area.${area}`)}</h2></div>
              <p>{t(now ? `record.standing.${standing(now)}` : 'record.notChecked')}</p>
              {known && next && <p><strong>{t('record.next')}</strong> {'title' in next ? next.title : t(`record.help.${next.help}`)}</p>}
              {done.length > 0 && <p>{t('record.doneCount', { count: done.length })}</p>}
              {known ? <ButtonLink to={`/record/area/${area}`}>{t('record.open', { area: t(`record.area.${area}`).toLowerCase() })}</ButtonLink>
                : <ButtonLink to={`/record/area/${area}/check`}>{t('record.check')}<span className="ll-visually-hidden"> {t(`record.area.${area}`)}</span></ButtonLink>}
            </li>
          );
        })}
      </ul>
      <Card flush><ul className="ll-list"><ListRow icon={HandHelping} title={t('record.helper')} detail={t('record.helper.row')} to="/record/helper" /></ul></Card>
      <Card title={t('record.private')}><p>{t('record.private.body')}</p></Card>
    </div>
  );
}
