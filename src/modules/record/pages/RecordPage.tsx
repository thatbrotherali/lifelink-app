import { FileText, GraduationCap, Hammer, Heart, ShieldCheck, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { formatDate, RECORD_AREAS, useT, type RecordArea } from '@/core';
import { Card, ListRow, PageHeader, VaultGate } from '@/ui';
import { useRecord } from '../parts/useRecord';
import { goalStep, inPlace, latest, nextFrom } from '../store';
import '../record.css';

export const AREA_ICONS: Record<RecordArea, LucideIcon> = { health: Heart, learning: GraduationCap, safety: ShieldCheck, work: Hammer };

export default function RecordPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('record.name')} intro={t('record.intro')} />
      <VaultGate><Overview /></VaultGate>
    </>
  );
}

function Overview() {
  const t = useT();
  const r = useRecord();
  if (!r.ready) return <p>{t('common.loading')}</p>;
  return (
    <div className="ll-stack">
      <ul className="record-areas">
        {RECORD_AREAS.map((area) => {
          const Icon = AREA_ICONS[area];
          const { now, before } = latest(r.checks, area);
          const goal = r.goals.map((g) => g.value).find((g) => g.area === area && !g.doneAt);
          const missing = nextFrom(now);
          // The member's own goal comes first, then what the check showed, then what the module suggests.
          const next = goal ? { text: goalStep(goal)?.text ?? goal.title, to: `/record/area/${area}` }
            : missing ? { text: t(`record.help.${missing.id}`), to: missing.help }
            : (() => { const f = r.facts.find((x) => x.area === area && x.kind === 'next'); return f && { text: f.title, to: f.to ?? `/record/area/${area}` }; })();
          const done = r.facts.filter((f) => f.area === area && f.kind === 'done').length + r.goals.filter((g) => g.value.area === area && g.value.doneAt).length;
          return (
            <li key={area} data-part={area}>
              <div className="record-area__head"><Icon size={26} aria-hidden /><h2>{t(`record.area.${area}`)}</h2></div>
              <p>{now ? <><strong>{t('record.inPlace', { count: inPlace(now).yes, of: inPlace(now).of })}</strong>{before && ` ${t('record.before', { count: inPlace(before).yes, date: formatDate(before.at) })}`}</> : t('record.notChecked')}</p>
              {next && <p>{t('record.next')} <Link to={next.to}>{next.text}</Link></p>}
              {done > 0 && <p>{t('record.doneCount', { count: done })}</p>}
              <Link className="ll-button ll-button--secondary" to={now ? `/record/area/${area}` : `/record/area/${area}/check`}>{t(now ? 'record.open' : 'record.check')}<span className="ll-visually-hidden"> {t(`record.area.${area}`)}</span></Link>
            </li>
          );
        })}
      </ul>
      <Card flush><ul className="ll-list"><ListRow icon={FileText} tint="learn-soft" title={t('record.cv')} detail={t('record.cv.row')} to="/record/cv" /></ul></Card>
      <Card title={t('record.private')}><p>{t('record.private.body')}</p></Card>
    </div>
  );
}
