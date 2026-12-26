import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatDate, useT } from '@/core';
import { Banner, Button, Card, IconButton, SegmentedControl, TextArea, TextField } from '@/ui';
import { offersSupport } from '../care';
import { addDays, dateOf, entries, isEmpty, parseSleep } from '../journal';
import { ACTIVITIES, ENERGIES, type Day, type Entry } from '../types';
import { MoodFaces } from './MoodFaces';
import { Support } from './Support';

/**
 * One day. Every change is kept at once, so there is nothing to finish and nothing is lost when the private
 * space locks. Remount it (key) for another day.
 */
export function DayForm({ day, today, saved, onDay }: { day: Day; today: Day; saved?: Entry; onDay: (d: Day) => void }) {
  const t = useT();
  const [draft, setDraft] = useState<Omit<Entry, 'at'>>(() => ({ ...saved }));
  const [sleep, setSleep] = useState(saved?.sleep === undefined ? '' : String(saved.sleep));
  const [status, setStatus] = useState<'saved' | 'failed' | 'removed'>();
  // The face is enough. The rest opens when asked for, when it holds something, or when there is plenty of room.
  const [more, setMore] = useState(() => window.matchMedia('(min-width: 768px)').matches || day !== today || !!(saved && (saved.energy || saved.activity || saved.sleep !== undefined || saved.note)));
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef<{ timer: ReturnType<typeof setTimeout>; run: () => void }>(undefined);

  const write = (next: Omit<Entry, 'at'>) => {
    clearTimeout(waiting.current?.timer);
    waiting.current = undefined;
    const { mood, activity, energy, note, sleep: hours } = next;
    const value = { mood, activity, energy, sleep: hours, note: note?.trim() || undefined, at: new Date().toISOString() };
    queue.current = queue.current
      .then(() => (isEmpty(value) ? entries.delete(day) : entries.put(day, value)))
      .then(() => setStatus('saved'), () => setStatus('failed'));
  };
  const change = (patch: Partial<Entry>, soon = false) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (!soon) return write(next);
    clearTimeout(waiting.current?.timer);
    const run = () => write(next);
    waiting.current = { run, timer: setTimeout(run, 600) };
  };
  useEffect(() => () => waiting.current?.run(), []);
  const remove = () => {
    clearTimeout(waiting.current?.timer);
    waiting.current = undefined;
    const before = draft;
    queue.current = queue.current.then(() => entries.delete(day)).then(
      () => { setDraft({}); setSleep(''); setStatus('removed'); },
      () => { setDraft(before); setStatus('failed'); },
    );
  };
  const badSleep = sleep.trim() !== '' && parseSleep(sleep) === undefined;
  const title = day === today ? t('wellbeing.today') : formatDate(dateOf(day), { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <Card
        title={title}
        action={
          <span className="ll-row">
            <IconButton icon={ChevronLeft} label={t('wellbeing.day.before')} onClick={() => onDay(addDays(day, -1))} />
            <IconButton icon={ChevronRight} label={t('wellbeing.day.after')} disabled={day >= today} onClick={() => onDay(addDays(day, 1))} />
          </span>
        }
      >
        <div className="ll-stack">
          <div className="wellbeing-choice wellbeing-choice--mood">
            <MoodFaces value={draft.mood} onChange={(mood) => change({ mood })} />
            {draft.mood && <Button variant="quiet" onClick={() => change({ mood: undefined })}>{t('wellbeing.clear')}<span className="ll-visually-hidden"> {t('wellbeing.mood')}</span></Button>}
          </div>
          <div><Button variant="quiet" className="wellbeing-more" icon={more ? ChevronUp : ChevronDown} aria-expanded={more} onClick={() => setMore(!more)}>{t(more ? 'wellbeing.less' : 'wellbeing.more')}</Button></div>
          {more && <>
          <p className="ll-muted">{t('wellbeing.day.optional')}</p>
          <Choice name="energy" options={ENERGIES} value={draft.energy} onChange={(energy) => change({ energy })} />
          <Choice name="activity" options={ACTIVITIES} value={draft.activity} onChange={(activity) => change({ activity })} />
          <div className="wellbeing-sleep">
            <TextField
              label={t('wellbeing.sleep')} hint={t('wellbeing.sleep.hint')} inputMode="decimal" autoComplete="off" value={sleep}
              error={badSleep ? t('wellbeing.sleep.error') : undefined}
              onChange={(e) => {
                setSleep(e.target.value);
                const hours = parseSleep(e.target.value);
                if (hours !== undefined || !e.target.value.trim()) change({ sleep: hours }, true);
              }}
            />
          </div>
          <TextArea label={t('wellbeing.note')} hint={t('wellbeing.note.hint')} value={draft.note ?? ''} maxLength={4000} onChange={(e) => change({ note: e.target.value }, true)} />
          </>}
          <div className="wellbeing-kept" data-idle={(!more && !status && isEmpty(draft)) || undefined}>
            <p role="status" className="ll-muted">{status === 'saved' ? t('wellbeing.kept') : status === 'removed' ? t('wellbeing.day.removed') : ''}</p>
            {!isEmpty(draft) && <Button variant="quiet" icon={Trash2} onClick={remove}>{t('wellbeing.day.remove')}</Button>}
          </div>
          {status === 'failed' && <Banner tone="danger" live>{t('wellbeing.saveFailed')}</Banner>}
        </div>
      </Card>
      {offersSupport(draft.note ?? '') && <Support gently />}
    </>
  );
}

function Choice<T extends string>({ name, options, value, onChange }: { name: string; options: readonly T[]; value?: T; onChange: (v: T | undefined) => void }) {
  const t = useT();
  return (
    <div className="wellbeing-choice">
      <SegmentedControl<T | ''> label={t(`wellbeing.${name}`)} value={value ?? ''} options={options.map((o) => ({ value: o, label: t(`wellbeing.${name}.${o}`) }))} onChange={(v) => onChange(v || undefined)} />
      {value && <Button variant="quiet" onClick={() => onChange(undefined)}>{t('wellbeing.clear')}<span className="ll-visually-hidden"> {t(`wellbeing.${name}`)}</span></Button>}
    </div>
  );
}
