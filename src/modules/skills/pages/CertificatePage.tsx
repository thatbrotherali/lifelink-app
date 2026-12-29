import { useState } from 'react';
import { useParams } from 'react-router';
import { isoDay, useT } from '@/core';
import { Banner, Button, ButtonLink, Card, DemoTag, PageHeader, TextField } from '@/ui';
import { byId, held, keep, lastDay, stateOf } from '../data';
import { useHeld, useStateText } from '../parts';
import '../skills.css';

export default function CertificatePage() {
  const t = useT();
  const q = byId(useParams().id);
  const [until, setUntil] = useState('');
  const [past, setPast] = useState(false);
  const mine = useHeld();
  const say = useStateText();
  const back = { to: '/skills', label: t('skills.name') };
  if (!q) return <PageHeader title={t('skills.unknown')} back={back} />;
  const h = mine(q.id);
  const state = stateOf(h);
  const good = state === 'current' || state === 'soon';
  const add = () => { if (until && until < isoDay()) { setPast(true); return; } void keep(q, 'told', until || undefined); };
  return (
    <>
      <PageHeader title={q.name} intro={q.plain} back={back} />
      <div className="ll-stack skills ll-measure">
        {h && <Banner tone={good ? 'ok' : 'warn'} title={say(q.id)} live>
          {h.proof === 'test' && good && <p>{t('skills.passed')}. {t('skills.passed.body')}</p>}
          {h.proof === 'checked' && good && <p>{t('skills.checked')}</p>}
        </Banner>}
        {q.kind === 'test' && <div><ButtonLink variant={good ? undefined : 'primary'} to={`/skills/${q.id}/test`}>{t(h ? 'skills.again' : 'skills.start')}</ButtonLink></div>}
        {state === 'told' && <Card title={t('skills.check')}><div className="ll-stack-s"><DemoTag /><p>{t('skills.check.body')}</p><div><Button variant="primary" onClick={() => void keep(q, 'checked', h!.until ?? lastDay(q))}>{t('skills.check')}</Button></div></div></Card>}
        <Card>
          <dl className="skills-facts">
            <div><dt>{t('skills.issuer')}</dt><dd>{q.issuer}</dd></div>
            <div><dt>{t('skills.how')}</dt><dd>{q.how}</dd></div>
            <div><dt>{t('skills.lasts')}</dt><dd>{q.years ? t('skills.lasts.years', { count: q.years }) : t('skills.lasts.open')}</dd></div>
          </dl>
          {q.note && <p>{q.note}</p>}
          <ul className="skills-links">{q.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.name}</a></li>)}</ul>
        </Card>
        {q.kind === 'official' && (state === 'none' || state === 'ended') && (
          <Card title={t('skills.have')}><div className="ll-stack-s">
            <p>{t('skills.have.body')}</p>
            <TextField type="date" label={t('skills.until')} hint={t('skills.until.hint')} error={past ? t('skills.until.past') : undefined} value={until} onChange={(e) => { setUntil(e.target.value); setPast(false); }} />
            <div><Button onClick={add}>{t('skills.add')}</Button></div>
          </div></Card>
        )}
        <Card title={t('skills.work')}><ButtonLink to={`/credits/jobs?needs=${q.id}`}>{t('skills.work.link')}</ButtonLink></Card>
        {h && <div><Button variant="quiet" onClick={() => void held.delete(q.id)}>{t('skills.remove')}</Button></div>}
      </div>
    </>
  );
}
