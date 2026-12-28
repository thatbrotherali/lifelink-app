import { Plus } from 'lucide-react';
import { formatDate, useT } from '@/core';
import { ButtonLink, Card, ListRow, PageHeader } from '@/ui';
import { RecordGate } from '../../parts/RecordGate';
import { dayKey } from '../../store';
import { answerBy, lastDay, listFor, PART_HELP, PARTS, type Due, type DueState } from '../dues';
import { countryName, useStand } from '../useStand';
import '../../record.css';

export default function DuePage() {
  const t = useT();
  return <><PageHeader title={t('record.due')} intro={t('record.due.intro')} back={{ to: '/record/stand', label: t('record.stand') }} /><RecordGate><List /></RecordGate></>;
}

function List() {
  const t = useT();
  const { ready, started, me, where, marks, dues } = useStand();
  if (!ready) return <p>{t('common.loading')}</p>;
  const tell = !started && <Card title={t('record.due.first')}><p>{t('record.stand.start')}</p><ButtonLink variant="primary" to="/record/stand/tell">{t('record.stand.tell')}</ButtonLink></Card>;
  const place = started && !where && <Card title={t('record.stand.noPlace')}><p>{t('record.stand.noPlace.body')}</p><ButtonLink variant="primary" to="/services/place">{t('record.stand.choosePlace')}</ButtonLink></Card>;
  const day = (d: string) => formatDate(`${d}T12:00:00`);
  const about = (d: Due) => {
    const mark = marks[d.id];
    if (mark?.state === 'asked') { const by = answerBy(d, mark); return t(by < dayKey() ? 'record.due.chase.short' : mark.stage === 'needs' ? 'record.due.needs.short' : d.answer || mark.by ? 'record.due.answerBy' : 'record.due.askAgain.short', { date: day(by) }); }
    const last = lastDay(d, me);
    return last ? t(last < dayKey() ? 'record.due.was' : 'record.due.by', { date: day(last) }) : undefined;
  };
  const group = (state: DueState | 'open', list: Due[]) => list.length > 0 && (
    <section key={state} className="ll-stack-s" aria-labelledby={`due-${state}`}>
      <h2 id={`due-${state}`}>{t(`record.due.group.${state}`)}</h2>
      <Card flush><ul className="ll-list">{list.map((d) => <ListRow key={d.id} title={d.title} detail={<>{d.owner}{marks[d.id]?.ref && <span className="stand-day">{t('record.track.refIs', { ref: marks[d.id]!.ref! })}</span>}{about(d) && <strong className="stand-day"> {about(d)}</strong>}</>} to={`/record/due/${d.id}`} />)}</ul></Card>
    </section>
  );
  const list = listFor(where?.country);
  const nothing = Object.values(dues).every((l: Due[]) => l.length === 0);
  return (
    <div className="ll-stack">
      {tell}{place}
      {started && where && me.who === 'other' && <p className="ll-measure">{t('record.due.other')}</p>}
      {started && list && (me.who === 'resident' || (me.who === 'refugee' && list.country === 'US')) && <p className="ll-measure">{t(`record.due.${me.who}.${list.country}`)}</p>}
      {started && where && !me.who && <p className="ll-measure">{t('record.due.unsaid')}</p>}
      {/* What is waited for comes before what could still be asked for: someone owes an answer. */}
      {group('asked', dues.asked)}{group('open', dues.open)}{group('no', dues.no)}{group('came', dues.came)}{group('notMine', dues.apart)}
      <div><ButtonLink icon={Plus} to="/record/due/add">{t('record.track.add')}</ButtonLink></div>
      {started && where && nothing && (
        <Card title={t(list ? 'record.due.none' : 'record.due.noCountry', { country: countryName(where.country) })}>
          <p>{t('record.due.none.body')}</p>
          <ul className="stand-links">{PARTS.filter((p) => me.parts[p] !== 'ok').map((p) => <li key={p}><ButtonLink variant="quiet" to={PART_HELP[p]}>{t(`record.help.part.${p}`)}</ButtonLink></li>)}</ul>
        </Card>
      )}
      {started && list && where?.region !== 'AU-QLD' && <p className="ll-muted ll-measure">{t(`record.due.region.${list.country}`)}</p>}
      {!nothing && list && <p className="ll-muted ll-measure">{t('record.due.checked', { date: day(list.checked) })}</p>}
    </div>
  );
}
