import { ChevronRight, FileText, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { formatDate, useProfile, useT } from '@/core';
import { ButtonLink, Card, PageHeader } from '@/ui';
import { RecordGate } from '../../parts/RecordGate';
import { focusOf, lastDay, PART_HELP, PARTS, reasons, type Due } from '../dues';
import { Levels } from '../Levels';
import { countryName, useStand } from '../useStand';
import '../../record.css';

export default function StandPage() {
  const t = useT();
  return <><PageHeader title={t('record.stand')} back={{ to: '/record', label: t('record.name') }} /><RecordGate><Mine /></RecordGate></>;
}

function Mine() {
  const t = useT();
  const name = useProfile()?.name ?? '';
  const { ready, started, me, where, dues } = useStand();
  if (!ready) return <p>{t('common.loading')}</p>;
  const focus = focusOf(me);
  const why = reasons(me);
  const next: Due | undefined = dues.open[0];
  const country = where && countryName(where.country);
  return (
    <div className="ll-stack">
      <section className="stand-me" aria-label={t('record.stand.standing')}>
        <UserRound size={34} aria-hidden />
        <div>
          <h2>{name}</h2>
          {me.who && country && <p className="stand-me__who">{t(`record.who.${me.who}.in`, { country })}</p>}
          <p>{t('record.stand.always')}</p>
        </div>
      </section>
      {!started ? (
        <section className="ll-stack-s ll-measure">
          <p>{t('record.stand.start')}</p>
          <div><ButtonLink variant="primary" to="/record/stand/tell">{t('record.stand.tell')}</ButtonLink></div>
          <p className="ll-muted">{t('record.stand.startNote')}</p>
        </section>
      ) : (
        <>
          {!where && <Card title={t('record.stand.noPlace')}><p>{t('record.stand.noPlace.body')}</p><ButtonLink variant="primary" to="/services/place">{t('record.stand.choosePlace')}</ButtonLink></Card>}
          {focus && where && (
            <section className="stand-focus" aria-labelledby="stand-focus">
              <h2 id="stand-focus">{t(`record.focus.${focus}`)}</h2>
              <p>{t(`record.focus.${focus}.body`)}</p>
              {next ? (
                <div className="stand-next">
                  <h3>{next.title}</h3>
                  <p>{next.owner}{lastDay(next, me) && <strong className="stand-day"> {t('record.due.by', { date: formatDate(`${lastDay(next, me)}T12:00:00`) })}</strong>}</p>
                  <div className="ll-row"><ButtonLink variant="primary" to={`/record/due/${next.id}`}>{t('record.stand.nextStep')}</ButtonLink>
                    <ButtonLink to="/record/due">{t('record.due.all', { count: dues.open.length + dues.asked.length })}</ButtonLink></div>
                </div>
              ) : dues.asked.length > 0 ? <div className="stand-next"><h3>{t('record.stand.waiting')}</h3><div><ButtonLink variant="primary" to="/record/due">{t('record.due.see')}</ButtonLink></div></div>
                : why.length > 0 ? <div className="stand-next"><p>{t('record.stand.noList')}</p><div><ButtonLink variant="primary" to={PART_HELP[why[0]!]}>{t(`record.help.part.${why[0]!}`)}</ButtonLink></div></div>
                  : <div className="ll-row"><ButtonLink variant="primary" to="/works">{t('record.stand.give')}</ButtonLink><ButtonLink to="/learn">{t('record.stand.learn')}</ButtonLink></div>}
            </section>
          )}
          <section aria-labelledby="stand-now" className="ll-stack-s">
            <h2 id="stand-now">{t('record.stand.now')}</h2>
            <ul className="stand-parts">
              {PARTS.map((p) => (
                <li key={p} data-state={!me.parts[p] ? 'open' : why.includes(p) ? 'needs' : 'ok'}>
                  <Link to={`/record/stand/tell/${p}`}>
                    <span><strong>{t(`record.part.${p}`)}</strong><span>{me.parts[p] ? t(`record.part.${p}.${me.parts[p]}`) : t('record.stand.notSaid')}</span></span>
                    <ChevronRight size={20} aria-hidden /><span className="ll-visually-hidden">{t('record.entry.change')}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="ll-muted">{t('record.stand.set', { date: formatDate(me.at) })}</p>
          </section>
          <Levels me={me} country={country} iso={where?.country} />
          <div className="ll-row"><ButtonLink icon={FileText} to="/record/stand/paper">{t('record.paper')}</ButtonLink><ButtonLink variant="quiet" to="/record/stand/tell">{t('record.stand.again')}</ButtonLink></div>
        </>
      )}
      <Card title={t('record.stand.rules')}>
        <ul className="stand-rules">{(['person', 'papers', 'switch', 'yours'] as const).map((r) => <li key={r}>{t(`record.rule.${r}`)}</li>)}</ul>
        <p className="ll-muted">{t('record.stand.official')}</p>
      </Card>
    </div>
  );
}
