import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatNumber, useT } from '@/core';
import { Button, Card, IconButton, SegmentedControl } from '@/ui';
import { addDays, dateOf, daysUntil, dayOf, type ByDay } from '../journal';
import { observe } from '../observations';
import { ACTIVITIES, ENERGIES, MOODS, type Day, type Entry } from '../types';

type View = 'week' | 'month';
/** A week ends with today. A month is a month of the calendar. `back` counts whole periods into the past. */
export function daysOf(view: View, back: number, today: Day): Day[] {
  if (view === 'week') return daysUntil(addDays(today, -7 * back), 7);
  const now = dateOf(today);
  const last = new Date(now.getFullYear(), now.getMonth() - back + 1, 0, 12);
  return daysUntil(dayOf(last), last.getDate());
}

export function LookBack({ all, today, onDay }: { all: ByDay; today: Day; onDay: (d: Day) => void }) {
  const t = useT();
  const [view, setView] = useState<View>('week');
  const [back, setBack] = useState(0);
  const [picked, setPicked] = useState<Day>();
  const days = daysOf(view, back, today);
  const written = days.filter((d) => all.has(d));
  const seen = observe(all, days);
  const span = view === 'week'
    ? t('wellbeing.span', { from: formatDate(dateOf(days[0]!), { day: 'numeric', month: 'short' }), to: formatDate(dateOf(days.at(-1)!), { day: 'numeric', month: 'short' }) })
    : formatDate(dateOf(days[0]!), { month: 'long', year: 'numeric' });
  const move = (n: number) => { setBack(back + n); setPicked(undefined); };
  const top = Math.max(12, Math.ceil(Math.max(0, ...written.map((d) => all.get(d)!.sleep ?? 0)) / 6) * 6);
  const words = <T extends string>(name: string, options: readonly T[]) => ({
    ticks: [0, Math.floor((options.length - 1) / 2), options.length - 1].filter((n, i, a) => a.indexOf(n) === i).map((i) => ({ at: i / (options.length - 1), label: t(`wellbeing.${name}.${options[i]}`) })),
    of: (v?: T) => (v ? options.indexOf(v) / (options.length - 1) : undefined),
  });
  const [mood, energy, activity] = [words('mood', MOODS), words('energy', ENERGIES), words('activity', ACTIVITIES)];
  const chart = { days, today, picked, onPick: setPicked };

  return (
    <Card title={t('wellbeing.back')}>
      <div className="ll-stack">
        <SegmentedControl label={t('wellbeing.back.show')} value={view} options={[{ value: 'week', label: t('wellbeing.back.week') }, { value: 'month', label: t('wellbeing.back.month') }]} onChange={(v) => { setView(v); setBack(0); setPicked(undefined); }} />
        <div className="wellbeing-span">
          <IconButton icon={ChevronLeft} label={t('wellbeing.back.earlier')} onClick={() => move(1)} />
          <strong role="status">{span}</strong>
          <IconButton icon={ChevronRight} label={t('wellbeing.back.later')} disabled={back === 0} onClick={() => move(-1)} />
        </div>
        {written.length === 0 ? <p className="ll-muted">{t('wellbeing.back.none')}</p> : (
          <>
            <div className="wellbeing-charts">
              <Chart {...chart} title={t('wellbeing.sleep')} ticks={[0, 0.5, 1].map((n) => ({ at: n, label: formatNumber(n * top) }))} bars value={(d) => { const h = all.get(d)?.sleep; return h === undefined ? undefined : h / top; }} />
              <Chart {...chart} title={t('wellbeing.mood')} ticks={mood.ticks} value={(d) => mood.of(all.get(d)?.mood)} />
              <Chart {...chart} title={t('wellbeing.energy')} ticks={energy.ticks} value={(d) => energy.of(all.get(d)?.energy)} />
              <Chart {...chart} title={t('wellbeing.activity')} ticks={activity.ticks} value={(d) => activity.of(all.get(d)?.activity)} />
            </div>
            <Picked day={picked} entry={picked ? all.get(picked) : undefined} onDay={onDay} />
            <details className="wellbeing-table">
              <summary>{t('wellbeing.back.table')}</summary>
              <div tabIndex={0} role="region" aria-label={t('wellbeing.back.tableOf', { span })}>
                <table>
                  <thead><tr>{['day', 'sleep', 'mood', 'energy', 'activity'].map((c) => <th key={c} scope="col">{t(`wellbeing.${c}`)}</th>)}</tr></thead>
                  <tbody>
                    {written.map((d) => {
                      const e = all.get(d)!;
                      return (
                        <tr key={d}>
                          <th scope="row"><button type="button" onClick={() => onDay(d)}>{formatDate(dateOf(d), { weekday: 'short', day: 'numeric', month: 'short' })}</button></th>
                          <td>{e.sleep === undefined ? '–' : formatNumber(e.sleep)}</td>
                          <td>{e.mood ? t(`wellbeing.mood.${e.mood}`) : '–'}</td>
                          <td>{e.energy ? t(`wellbeing.energy.${e.energy}`) : '–'}</td>
                          <td>{e.activity ? t(`wellbeing.activity.${e.activity}`) : '–'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
        {seen.length > 0 && (
          <section className="ll-stack-s" aria-labelledby="wellbeing-see">
            <h3 id="wellbeing-see">{t('wellbeing.see')}</h3>
            <ul className="wellbeing-points">{seen.map((o) => <li key={o.key}>{t(`wellbeing.see.${o.key}`, o.params)}</li>)}</ul>
            <p className="ll-small ll-muted">{t('wellbeing.see.note')}</p>
          </section>
        )}
      </div>
    </Card>
  );
}

/** What the member wrote on the day they touched in a chart. */
function Picked({ day, entry, onDay }: { day?: Day; entry?: Entry; onDay: (d: Day) => void }) {
  const t = useT();
  if (!day) return <p className="ll-small ll-muted">{t('wellbeing.back.touch')}</p>;
  const parts = entry && [
    entry.sleep !== undefined && t('wellbeing.said.sleep', { hours: formatNumber(entry.sleep) }),
    ...(['mood', 'energy', 'activity'] as const).map((k) => entry[k] && `${t(`wellbeing.${k}`)}: ${t(`wellbeing.${k}.${entry[k]}`)}`),
  ].filter(Boolean).join('. ');
  return (
    <div className="wellbeing-picked">
      <p><strong>{formatDate(dateOf(day), { weekday: 'long', day: 'numeric', month: 'long' })}</strong></p>
      <p>{parts || (entry ? '' : t('wellbeing.said.nothing'))}</p>
      {entry?.note && <p className="wellbeing-picked__note">{entry.note}</p>}
      <div><Button variant="quiet" onClick={() => onDay(day)}>{t('wellbeing.back.open')}</Button></div>
    </div>
  );
}

/** One measure, one colour, and gaps where nothing was written. The table below holds the same for screen readers. */
function Chart({ title, days, today, ticks, value, bars, picked, onPick }: {
  title: string; days: Day[]; today: Day; ticks: { at: number; label: string }[]; value: (d: Day) => number | undefined; bars?: boolean; picked?: Day; onPick: (d: Day) => void;
}) {
  const t = useT();
  const count = days.filter((d) => value(d) !== undefined).length;
  if (count === 0) return null;
  const many = days.length > 7;
  return (
    <figure className="wellbeing-chart">
      <figcaption>{title}</figcaption>
      <div role="img" aria-label={t('wellbeing.back.chart', { title, count })} className="wellbeing-chart__frame">
        <div className="wellbeing-chart__scale">{ticks.map((k) => <span key={k.at} style={{ insetBlockEnd: `${k.at * 100}%` }}>{k.label}</span>)}</div>
        <div className="wellbeing-chart__plot" data-many={many || undefined}>
          {ticks.map((k) => <i key={k.at} style={{ insetBlockEnd: `${k.at * 100}%` }} />)}
          {days.map((d) => {
            const v = value(d);
            return (
              <div key={d} data-picked={d === picked || undefined} onClick={() => d <= today && onPick(d)} onPointerEnter={(e) => { if (e.pointerType === 'mouse' && d <= today) onPick(d); }}>
                {v !== undefined && <b data-bar={bars || undefined} style={bars ? { blockSize: `max(${v * 100}%, 2px)` } : { insetBlockEnd: `calc(${v * 100}% - 5px)` }} />}
              </div>
            );
          })}
        </div>
        <div className="wellbeing-chart__days" data-many={many || undefined}>
          {days.map((d, i) => <span key={d}>{many ? (i % 7 === 0 ? i + 1 : '') : formatDate(dateOf(d), { weekday: 'short' })}</span>)}
        </div>
      </div>
    </figure>
  );
}
