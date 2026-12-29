import { useState } from 'react';
import { addDays, FIT_DAYS, fitNow, formatDate, useStore, useT, type Fit } from '@/core';
import { Banner, Button, ButtonLink, Card, Checkbox, PageHeader } from '@/ui';
import { answerFit, ASKS, fit } from '../fit';
import '../skills.css';

export default function FitPage() {
  const t = useT();
  const { entries } = useStore(fit);
  const now = fitNow(entries[0]?.value);
  const [ticked, setTicked] = useState<string[]>([]);
  const [again, setAgain] = useState(false);
  const answer = (a: Fit['answer']) => { setTicked([]); setAgain(false); void answerFit(a); };
  return (
    <>
      <PageHeader title={t('skills.fit')} intro={t('skills.fit.intro')} back={{ to: '/wellbeing', label: t('skills.health') }} />
      <div className="ll-stack ll-measure">
        {now && !again ? (
          <>
            <Banner tone={now.answer === 'rest' ? 'info' : 'ok'} live title={t(`skills.fit.done.${now.answer}`)}>
              <p>{t(`skills.fit.done.${now.answer}.body`, { date: formatDate(new Date(`${addDays(now.day, FIT_DAYS)}T00:00`), { dateStyle: 'medium' }) })}</p>
            </Banner>
            <div className="ll-row">
              {now.answer === 'rest' ? <><ButtonLink variant="primary" to="/record/due">{t('skills.fit.due')}</ButtonLink><ButtonLink to="/wellbeing">{t('skills.health')}</ButtonLink></> : <ButtonLink variant="primary" to="/credits/jobs">{t('skills.fit.jobs')}</ButtonLink>}
              <Button onClick={() => setAgain(true)}>{t('skills.fit.again')}</Button>
            </div>
          </>
        ) : (
          <>
            <Card title={t('skills.fit.ask')}><div className="ll-stack-s">
              <p>{t('skills.fit.ask.body')}</p>
              {ASKS.map((a) => <Checkbox key={a} label={t(`skills.fit.${a}`)} checked={ticked.includes(a)} onChange={(on) => setTicked(on ? [...ticked, a] : ticked.filter((x) => x !== a))} />)}
            </div></Card>
            {ticked.length > 0 && <Card title={t('skills.fit.think')}><ul className="skills-know">{ASKS.filter((a) => ticked.includes(a)).map((a) => <li key={a}>{t(`skills.fit.${a}.tip`)}</li>)}</ul></Card>}
            <section className="ll-stack-s" aria-labelledby="fit-you">
              <h2 id="fit-you">{t('skills.fit.you')}</h2>
              <p>{t('skills.fit.you.body')}</p>
              <div className="ll-stack-s">
                <div><Button onClick={() => answer('yes')}>{t('skills.fit.yes')}</Button></div>
                <div><Button onClick={() => answer('change')}>{t('skills.fit.change')}</Button></div>
                <div><Button onClick={() => answer('rest')}>{t('skills.fit.rest')}</Button></div>
              </div>
            </section>
          </>
        )}
        <p className="ll-muted">{t('skills.fit.private')}</p>
      </div>
    </>
  );
}
