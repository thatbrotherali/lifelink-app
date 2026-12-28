import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { formatNumber, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, Card, DemoTag, PageHeader, SegmentedControl, Select, Tag, TextField, useToast } from '@/ui';
import { balance, creditsFor, MAX_HOURS, type Holder } from '../ledger';
import {
  BUSINESSES, confirmShift, declineShift, dropShift, finishShift, give, moves, passOn, pledges, postPledge, postShift,
  PROGRAMS, redeemPledge, reset, retire, shifts, start, takeShift, type Outcome,
} from '../trial';
import '../market.css';

type Side = 'member' | 'program' | 'business';

export default function CreditsPage() {
  const t = useT();
  const toast = useToast();
  const [side, setSide] = useState<Side>('member');
  const [program, setProgram] = useState<string>(PROGRAMS[0]);
  const [business, setBusiness] = useState<string>(BUSINESSES[0]);
  const work = useStore(shifts);
  const offers = useStore(pledges);
  const all = useStore(moves).entries.map((e) => e.value);
  const label = (title: string) => (title.startsWith('market.seed.') ? t(title) : title);
  const amount = (count: number) => t('market.amount', { count });

  /** Does one step, then says in words what happened. */
  const run = async (step: Promise<Outcome>, done: string) => {
    try {
      const outcome = await step;
      toast(outcome.ok ? done : t(`market.refused.${outcome.reason}`));
      return outcome.ok;
    } catch {
      toast(t('market.failed'));
      return false;
    }
  };
  if (work.status === 'loading' || offers.status === 'loading') return null;
  const header = (
    <PageHeader title={t('market.credits')} intro={t('market.credits.intro')} back={{ to: '/market', label: t('market.name') }} actions={<DemoTag />} />
  );
  if (work.entries.length === 0) {
    return (
      <div className="market">
        {header}
        <Card className="ll-measure">
          <ol className="market-loop">
            {(['work', 'confirm', 'use', 'return'] as const).map((k) => (
              <li key={k}><strong>{t(`market.loop.${k}`)}</strong><span>{t(`market.loop.${k}.body`)}</span></li>
            ))}
          </ol>
          <div className="ll-stack">
            <Banner tone="warn" title={t('market.trial')}>{t('market.trial.body')}</Banner>
            <p><Link to="/credits">{t('market.full')}</Link></p>
            <div><Button variant="primary" icon={ArrowRight} onClick={() => void start()}>{t('market.start')}</Button></div>
          </div>
        </Card>
      </div>
    );
  }

  const who: Holder = side === 'member' ? 'me' : side === 'program' ? `program:${program}` : `business:${business}`;
  const held = balance(all, who);
  const shiftRows = work.entries.filter(({ value: s }) => side !== 'program' || s.program === program);
  const offerRows = offers.entries.filter(({ value: p }) => side !== 'business' || p.business === business);
  const waiting = work.entries.find((s) => s.value.state === 'done')?.value.program;

  return (
    <div className="market">
      {header}
      <div className="ll-stack">
        <SegmentedControl label={t('market.side')} value={side} onChange={setSide} options={(['member', 'program', 'business'] as const).map((value) => ({ value, label: t(`market.side.${value}`) }))} />
        {side === 'program' && <Select label={t('market.which.program')} value={program} onChange={(e) => setProgram(e.target.value)} options={PROGRAMS.map((value) => ({ value, label: t(`market.program.${value}`) }))} />}
        {side === 'business' && <Select label={t('market.which.business')} value={business} onChange={(e) => setBusiness(e.target.value)} options={BUSINESSES.map((value) => ({ value, label: t(`market.business.${value}`) }))} />}

        <section className="market-hero" aria-labelledby="market-held">
          <h2 id="market-held">{t(`market.held.${side}`)}</h2>
          <p className="market-balance" aria-live="polite">{amount(held)}</p>
          <p>{t(`market.held.${side}.body`)}</p>
          {side === 'member' && waiting && (
            <div><Button onClick={() => { setProgram(waiting); setSide('program'); }}>{t('market.seeProgram', { name: t(`market.program.${waiting}`) })}</Button></div>
          )}
          {side === 'business' && held > 0 && (
            <div className="ll-row">
              <Button onClick={() => void run(passOn(business, 'meals'), t('market.did.passed', { name: t('market.program.meals') }))}>{t('market.passOn', { name: t('market.program.meals') })}</Button>
              <Button onClick={() => void run(retire(business), t('market.did.retired'))}>{t('market.retire')}</Button>
            </div>
          )}
        </section>

        <div className="market-columns">
          {side !== 'business' && (
            <Card title={t(side === 'member' ? 'market.earn' : 'market.shifts')}>
              {shiftRows.length === 0 && <p className="ll-muted">{t('market.noShifts')}</p>}
              <ul className="market-items">
                {shiftRows.map(({ key, value: s }) => (
                  <li key={key}>
                    <div className="market-item">
                      <strong>{label(s.title)}</strong>
                      <span className="ll-muted">{t(`market.program.${s.program}`)}, {t('market.hours', { count: s.hours })}</span>
                      <span className="market-worth">{amount(creditsFor(s.hours))}</span>
                    </div>
                    <div className="ll-row">
                      {s.state !== 'open' && <Tag tone={s.state === 'confirmed' ? 'ok' : 'neutral'}>{t(`market.state.${s.state}`)}</Tag>}
                      {side === 'member' && s.state === 'open' && <Button aria-label={t('market.take.label', { title: label(s.title) })} onClick={() => void run(takeShift(key), t('market.did.taken'))}>{t('market.take')}</Button>}
                      {side === 'member' && s.state === 'taken' && (
                        <>
                          <Button variant="primary" onClick={() => void run(finishShift(key), t('market.did.finished', { name: t(`market.program.${s.program}`) }))}>{t('market.finish')}</Button>
                          <Button variant="quiet" onClick={() => void run(dropShift(key), t('market.did.dropped'))}>{t('market.drop')}</Button>
                        </>
                      )}
                      {side === 'program' && s.state === 'done' && (
                        <>
                          <Button variant="primary" onClick={() => void run(confirmShift(key), t('market.did.confirmed', { count: creditsFor(s.hours) }))}>{t('market.confirm')}</Button>
                          <Button onClick={() => void run(declineShift(key), t('market.did.declined'))}>{t('market.decline')}</Button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {side === 'program' && <PostShift onPost={(title, hours) => run(postShift(program, title, hours), t('market.did.posted'))} />}
            </Card>
          )}
          <Card title={t(side === 'business' ? 'market.pledges' : 'market.use')}>
            <ul className="market-items">
              {offerRows.map(({ key, value: p }) => (
                <li key={key}>
                  <div className="market-item">
                    <strong>{label(p.title)}</strong>
                    <span className="ll-muted">{t(`market.business.${p.business}`)}, {t('market.left', { count: p.left })}</span>
                    <span className="market-worth">{amount(p.price)}</span>
                  </div>
                  {side !== 'business' && (
                    <Button aria-label={t('market.redeem.label', { title: label(p.title) })} disabled={held < p.price || p.left < 1} onClick={() => void run(redeemPledge(key, who), t('market.did.used', { title: label(p.title) }))}>
                      {held < p.price ? t('market.needs', { count: p.price - held }) : t('market.redeem')}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            {side === 'business' && <PostPledge onPost={(title, price, left) => run(postPledge(business, title, price, left), t('market.did.pledged'))} />}
          </Card>
          {side === 'member' && (
            <Card title={t('market.give')}>
              <p>{t('market.give.body')}</p>
              <ul className="market-items">
                {PROGRAMS.map((id) => (
                  <li key={id}>
                    <div className="market-item"><strong>{t(`market.program.${id}`)}</strong><span className="ll-muted">{t(`market.program.${id}.about`)}</span></div>
                    <Button aria-label={t('market.give.label', { name: t(`market.program.${id}`) })} disabled={held < 5} onClick={() => void run(give(id, 5), t('market.did.gave', { name: t(`market.program.${id}`) }))}>{t('market.give.five', { count: formatNumber(5) })}</Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        <Banner title={t('market.trial')}>{t('market.trial.body')}</Banner>
        <p className="ll-small ll-muted">{t('market.health')}</p>
        <div className="ll-row">
          <ButtonLink to="/market/ledger">{t('market.ledger.open')}</ButtonLink>
          <Button variant="quiet" onClick={() => void reset().then(() => setSide('member'))}>{t('market.reset')}</Button>
        </div>
      </div>
    </div>
  );
}

function PostShift({ onPost }: { onPost: (title: string, hours: number) => Promise<boolean> }) {
  const t = useT();
  const [title, setTitle] = useState('');
  const [hours, setHours] = useState('1');
  return (
    <form className="market-post" onSubmit={(e) => { e.preventDefault(); void onPost(title, Number(hours)).then((ok) => ok && setTitle('')); }}>
      <h3>{t('market.post.shift')}</h3>
      <TextField label={t('market.post.what')} value={title} maxLength={80} required onChange={(e) => setTitle(e.target.value)} />
      <Select label={t('market.post.hours')} value={hours} onChange={(e) => setHours(e.target.value)} options={Array.from({ length: MAX_HOURS }, (_, i) => ({ value: String(i + 1), label: t('market.hours', { count: i + 1 }) }))} />
      <div><Button type="submit">{t('market.post.add')}</Button></div>
    </form>
  );
}
function PostPledge({ onPost }: { onPost: (title: string, price: number, left: number) => Promise<boolean> }) {
  const t = useT();
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('5');
  const [left, setLeft] = useState('10');
  return (
    <form className="market-post" onSubmit={(e) => { e.preventDefault(); void onPost(title, Number(price), Number(left)).then((ok) => ok && setTitle('')); }}>
      <h3>{t('market.post.pledge')}</h3>
      <TextField label={t('market.post.offer')} value={title} maxLength={80} required onChange={(e) => setTitle(e.target.value)} />
      <TextField label={t('market.post.price')} type="number" inputMode="numeric" min={1} max={500} value={price} onChange={(e) => setPrice(e.target.value)} />
      <TextField label={t('market.post.left')} type="number" inputMode="numeric" min={1} max={1000} value={left} onChange={(e) => setLeft(e.target.value)} />
      <div><Button type="submit">{t('market.post.add')}</Button></div>
    </form>
  );
}
