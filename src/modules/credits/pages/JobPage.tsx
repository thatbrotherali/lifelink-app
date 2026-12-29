import { Link, useParams } from 'react-router';
import { formatDate, useT } from '@/core';
import { ButtonLink, Card, PageHeader } from '@/ui';
import { amount, Header, PaperLink, WholePrice } from '../parts';
import { billFor } from '../engine/bill';
import { bodyNote, missingFor, nameOf, useReady } from '../ready';
import { jobById, proofs } from '../town';

export default function JobPage() {
  const t = useT();
  const job = jobById(useParams().id);
  const now = useReady();
  if (!job) return <PageHeader title={t('credits.job.unknown')} back={{ to: '/credits/jobs', label: t('credits.jobs') }} />;
  const missing = now ? missingFor(job, now) : [];
  const from = (x: { source_name: string; source_url: string; date: string }) => <a href={x.source_url} target="_blank" rel="noreferrer">{x.source_name}, {formatDate(new Date(`${x.date}T00:00`), { dateStyle: 'medium' })}</a>;
  const cents = (n: number) => amount(Math.round(n * 100));
  return (
    <>
      <Header title={job.name} intro={job.plain} />
      <div className="ll-stack credits ll-measure">
        <section className="credits-wallet" aria-labelledby="job-rate"><h2 id="job-rate">{t('credits.job.rate')}</h2><p className="credits-big">{cents(job.rate)}</p><p>{t('credits.job.casual', { amount: cents(job.casual_rate) })}</p>
          {now && !missing.length && <div><ButtonLink variant="primary" to={`/credits/shift?job=${job.id}`}>{t('credits.job.try')}</ButtonLink></div>}</section>
        <Card title={t(missing.length ? 'credits.job.train' : 'credits.job.ready')}>
          {now && (missing.length > 0 ? <><p>{t('credits.job.train.body')}</p><ul className="credits-points">{missing.map((g) => <li key={g.join()}>{g.map((id, i) => <span key={id}>{i > 0 && ` ${t('credits.or')} `}<Link to={`/skills/${id}`}>{nameOf([id], '')}</Link></span>)}</li>)}</ul></> : <p>{t('credits.job.ready.body')}</p>)}
          <p>{t(`credits.body.${bodyNote(job)}`)}</p>
        </Card>
        <Card title={t('credits.job.working')}>
          <p>{job.working}</p>
          <dl className="credits-sum">
            <div><dt>{t(job.floor_is_general ? 'credits.job.floor.general' : 'credits.job.floor')}<span>{from(job.legal_floor)}</span></dt><dd>{cents(job.legal_floor.amount)}</dd></div>
            {job.market && <div><dt>{t('credits.job.market')}<span>{from(job.market)}</span></dt><dd>{cents(job.market.pay)}</dd></div>}
          </dl>
          <p className="credits-small">{t('credits.job.unchecked')}</p>
        </Card>
        <Card title={t('credits.price')}><p>{t('credits.price.body')}</p><WholePrice bill={billFor(Math.round(job.rate * 100))} /><p className="credits-small">{t('credits.price.example')}</p><PaperLink id="R3" /></Card>
        <Card title={t('credits.job.does')}><ul className="credits-points">{job.does.map((d) => <li key={d}>{d}</li>)}</ul></Card>
        {job.needs.length > 0 && <Card title={t('credits.job.needs')}><ul className="credits-points">{job.needs.map((d) => <li key={d}>{d}</li>)}</ul></Card>}
        <Card title={t('credits.job.proof')}><dl className="credits-proof">{proofs.filter((p) => job.proofs.includes(p.id)).map((p) => <div key={p.id}><dt>{p.name}</dt><dd>{p.plain}</dd><dd><strong>{t('credits.job.never')}</strong> {p.never_keeps}</dd></div>)}</dl></Card>
        <Card title={t('credits.job.replaces')}><p>{job.replaces_paid_job_check}</p></Card>
        <PaperLink id="R2" /><PaperLink id="V2" />
      </div>
    </>
  );
}
