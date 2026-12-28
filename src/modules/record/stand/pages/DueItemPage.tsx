import { ExternalLink, Phone } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { formatDate, useT, useVaultStatus } from '@/core';
import { Banner, Button, Card, PageHeader, useToast } from '@/ui';
import { RecordGate } from '../../parts/RecordGate';
import { dayKey } from '../../store';
import { answerBy, DUES, kept, lastDay, OWN, ownDue, reviewBy, type Due, type DueState } from '../dues';
import { Details } from '../Details';
import { useStand } from '../useStand';
import '../../record.css';

export default function DueItemPage() {
  const t = useT();
  const { id } = useParams();
  const due = DUES.find((d) => d.id === id);
  if (id?.startsWith(OWN)) return <Own id={id} />;
  return <><PageHeader title={due?.title ?? t('record.notHere')} back={{ to: '/record/due', label: t('record.due') }} />{due && <RecordGate><Item due={due} /></RecordGate>}</>;
}

/** A private title: nothing of it is shown before the passcode. */
function Own({ id }: { id: string }) {
  const t = useT();
  const { ready, marks } = useStand();
  const open = useVaultStatus() === 'unlocked';
  const due = ownDue(id, marks[id]);
  return <><PageHeader title={open ? due?.title ?? (ready ? t('record.notHere') : '') : t('record.due')} back={{ to: '/record/due', label: t('record.due') }} /><RecordGate>{due && <Item due={due} />}</RecordGate></>;
}

function Item({ due: d }: { due: Due }) {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const [sure, setSure] = useState(false);
  const { ready, me, marks } = useStand();
  if (!ready) return <p>{t('common.loading')}</p>;
  const mark = marks[d.id];
  const state = mark?.state;
  const day = (x: string) => formatDate(`${x}T12:00:00`);
  const last = lastDay(d, me);
  const late = !!last && last < dayKey();
  const by = mark && answerBy(d, mark);
  const again = mark && reviewBy(d, mark);
  const own = d.id.startsWith(OWN);
  // What was noted about the case stays with it. A new request has a new day to wait for.
  const put = (s: DueState) => kept.put(d.id, { ...mark, state: s, day: dayKey(), ...(s === 'asked' && { by: undefined, stage: undefined }) }).catch(() => toast(t('record.failed')));
  const undo = () => kept.delete(d.id).catch(() => toast(t('record.failed')));
  const call = d.phone && (state === undefined || state === 'asked' || state === 'no');
  const page = (primary: boolean, url = d.url, label = t('record.due.page')) => <a className={`ll-button ll-button--${primary ? 'primary' : 'secondary'}`} href={url} target="_blank" rel="noreferrer"><ExternalLink size={20} aria-hidden />{label}</a>;
  return (
    <div className="ll-stack ll-measure">
      {last && !state && <Banner tone={late ? 'warn' : 'info'} title={t(late ? 'record.due.was' : 'record.due.by', { date: day(last) })}>{late ? d.late : d.limit!.text}</Banner>}
      {state === 'asked' && <Banner tone={by! < dayKey() ? 'warn' : 'info'} title={t('record.due.askedOn', { date: day(mark!.day) })}>{t(by! < dayKey() ? 'record.due.chase' : mark!.stage === 'needs' ? 'record.due.needs' : d.answer || mark!.by ? 'record.due.answerBy' : 'record.due.askAgain', { date: day(by!) })} {d.answer?.text}</Banner>}
      {state === 'came' && <Banner tone="ok" title={t('record.due.cameOn', { date: day(mark!.day) })}>{t('record.due.came.body')}</Banner>}
      {state === 'no' && <Banner tone="info" title={t('record.due.no')}>{again ? t(d.id.startsWith('us-') ? 'record.due.review.firm' : 'record.due.review', { date: day(again) }) : t('record.due.no.body')}</Banner>}
      {d.about && <p>{d.about}</p>}
      <p><strong>{t('record.due.owner')}</strong> {d.owner}</p>
      {!own && <div className="ll-row">
        {call && <a className="ll-button ll-button--primary" href={`tel:${d.phone!.replace(/\s/g, '')}`}><Phone size={20} aria-hidden />{t('record.due.call', { number: d.phone! })}</a>}
        {state === 'no' && again ? page(!call, d.review!.url, t('record.due.reviewPage')) : page(!call && state !== 'came' && state !== 'notMine')}
      </div>}
      {!state && d.limit && !last && <p>{d.limit.text}</p>}
      {mark && state !== 'notMine' && <Details id={d.id} mark={mark} />}
      {!own && (!state || state === 'asked') && (
        <>
          {d.wait && <p>{d.wait}</p>}
          <Card title={t('record.due.bring')}><ul className="stand-rules">{d.papers.map((p) => <li key={p}>{t(`record.paperwork.${p}`)}</li>)}</ul>{!['none', 'any'].includes(d.papers[0]!) && <p className="ll-muted">{t('record.due.bring.missing')}</p>}</Card>
          <Card title={t('record.due.say')}><p>{t('record.due.say.words', { title: d.title })}</p></Card>
        </>
      )}
      <section className="ll-stack-s" aria-labelledby="due-mark">
        <h2 id="due-mark">{t('record.due.track')}</h2>
        <div className="ll-row">
          {!state && <><Button onClick={() => void put('asked')}>{t('record.due.asked')}</Button><Button variant="quiet" onClick={() => void put('notMine')}>{t('record.due.notMine')}</Button></>}
          {state === 'asked' && <><Button onClick={() => void put('came')}>{t('record.due.came')}</Button><Button onClick={() => void put('no')}>{t('record.due.saidNo')}</Button>{by! < dayKey() && <Button variant="quiet" onClick={() => void put('asked')}>{t('record.due.askedAgain')}</Button>}</>}
          {state === 'no' && <Button onClick={() => void put('asked')}>{t('record.due.askedReview')}</Button>}
          {state && !own && <Button variant="quiet" onClick={() => void undo()}>{t('record.due.undo')}</Button>}
          {own && !sure && <Button variant="quiet" onClick={() => setSure(true)}>{t('record.track.delete')}</Button>}
        </div>
        {own && sure && <Banner tone="warn" title={t('record.track.delete.sure')}><div className="ll-row"><Button variant="danger" onClick={() => void kept.delete(d.id).then(() => navigate('/record/due', { replace: true }), () => toast(t('record.failed')))}>{t('record.track.delete.yes')}</Button><Button onClick={() => setSure(false)}>{t('record.track.delete.no')}</Button></div></Banner>}
        <p className="ll-muted">{t('record.due.trackNote')}</p>
      </section>
    </div>
  );
}
