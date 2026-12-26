import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { formatDate, useProfile, useStore, useT } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, Card, Checkbox, PageHeader, SegmentedControl, VaultGate } from '@/ui';
import { appointments, byDay, dateOf, daysUntil, entries, medicines } from '../journal';
import { Support } from '../parts/Support';
import { useToday } from '../parts/useToday';
import { asText, buildSummary, type SummaryChoice } from '../summary';
import '../wellbeing.css';

const PARTS = ['journal', 'medicines', 'appointments', 'notes'] as const;

export default function SummaryPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('wellbeing.summary')} intro={t('wellbeing.summary.intro')} back={{ to: '/wellbeing', label: t('wellbeing.name') }} />
      <div className="wellbeing-tool">
        <VaultGate><Summary /></VaultGate>
        <Support />
      </div>
    </>
  );
}

function Summary() {
  const t = useT();
  const today = useToday();
  const profile = useProfile();
  const [length, setLength] = useState(28);
  // Notes are the most personal part, so they are left out unless chosen.
  const [choice, setChoice] = useState<SummaryChoice>({ journal: true, medicines: true, appointments: true, notes: false });
  const [journal, pills, visits] = [useStore(entries), useStore(medicines), useStore(appointments)];
  const days = daysUntil(today, length);
  const date = (d: string) => formatDate(dateOf(d), { dateStyle: 'long' });
  const heading = [
    t('wellbeing.summary.title', { name: profile?.name ?? '' }),
    t('wellbeing.summary.dates', { from: date(days[0]!), to: date(today) }),
    t('wellbeing.summary.own'),
  ];
  const sections = buildSummary({ days, entries: byDay(journal.entries), medicines: pills.entries, appointments: visits.entries }, choice);
  return (
    <>
      <Card title={t('wellbeing.summary.choose')} className="wellbeing-noprint">
        <div className="ll-stack">
          <SegmentedControl label={t('wellbeing.summary.length')} value={length} options={[14, 28, 91].map((n) => ({ value: n, label: t('wellbeing.summary.weeks', { count: n / 7 }) }))} onChange={setLength} />
          <div>{PARTS.map((p) => <Checkbox key={p} label={t(`wellbeing.summary.with.${p}`)} checked={choice[p]} onChange={(on) => setChoice({ ...choice, [p]: on })} />)}</div>
          <Banner tone="warn">{t('wellbeing.summary.warning')}</Banner>
          <div className="ll-row">
            <Button variant="primary" icon={Printer} onClick={() => window.print()}>{t('wellbeing.summary.print')}</Button>
            <Button icon={Download} onClick={() => platform.files.save(`lifelink-summary-${today}.txt`, new Blob([asText(heading, sections)], { type: 'text/plain' }))}>{t('wellbeing.summary.save')}</Button>
          </div>
        </div>
      </Card>
      <article className="wellbeing-print" aria-label={t('wellbeing.summary.preview')}>
        <h2>{heading[0]}</h2>
        {heading.slice(1).map((l) => <p key={l}>{l}</p>)}
        {sections.map((s) => (
          <section key={s.title}>
            <h3>{s.title}</h3>
            {s.rows && (
              <div className="wellbeing-print__table" tabIndex={0} role="region" aria-label={s.title}>
                <table>
                  <thead><tr>{s.rows[0]!.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
                  <tbody>{s.rows.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
                </table>
              </div>
            )}
            {s.lines?.map((l, i) => <p key={i} className="wellbeing-print__line">{l}</p>)}
          </section>
        ))}
      </article>
    </>
  );
}
