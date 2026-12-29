import { Handshake } from 'lucide-react';
import { useState } from 'react';
import { formatNumber, useT } from '@/core';
import { Button, Card, SegmentedControl, Switch } from '@/ui';
import funding from '../content/funding.json';
import { billed, billFor, type Bill } from '../engine/bill';
import { cover, FREE, freeInPool, inPool, inWallets, year, type PoolCommand, type PoolRefusal } from '../engine/pool';
import { amount, Header, PaperLink, WholePrice } from '../parts';
import { PAY, poolAct, poolAgain, SHARE, split, usePool } from '../poolStore';
import { cents, jobById } from '../town';

const SCOPES = ['town', 'qld', 'au'] as const;
const LEAVE = [0, funding.leaving.left_rate, 0.25, 0.5] as const;
/** What moves with the world's prices. Rent for land and the state's own businesses do not. */
const PRICED = ['coal', 'gas', 'minerals', 'prrt'];
const COOK = billFor(cents(jobById('community-cook')!.rate), 4);
const CARE = billFor(cents(jobById('family-carer')!.rate), 4);
const FOOD = cents(85);
const POWER = cents(60);
const SHIFT = cents(funding.hour.now);
const THANKS = cents(50);
const BOOKS = cents(2_000);
const AFTER = [1, 5, 10] as const;

export default function PoolPage() {
  const t = useT();
  const pool = usePool();
  const [refused, setRefused] = useState<{ on: string; why: PoolRefusal }>();
  const [on, setOn] = useState('');
  const [scope, setScope] = useState<(typeof SCOPES)[number]>('town');
  const [leave, setLeave] = useState(1);
  const [after, setAfter] = useState<(typeof AFTER)[number]>(1);
  const [prices, setPrices] = useState<'now' | 'low'>('now');
  const whole = (n: number) => formatNumber(n, { maximumFractionDigits: 0 });
  const million = (n: number) => t('credits.pool.million', { n: formatNumber(n / 1e6, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) });

  const parts = (b: Bill) => ({ now: amount(b.now), later: amount(b.later), support: amount(b.support) });
  const run = (id: string, c: PoolCommand) => { const why = poolAct(c); setRefused(why ? { on: id, why } : undefined); setOn(id); };
  const last = pool.last.at(-1);
  const answer = (id: string) => (
    <div role="status" className="credits-answer">
      {on === id && (refused?.on === id ? <p className="credits-refused">{t(`credits.pool.no.${refused.why}`)}</p> : last && <p className="credits-ok">{t(`credits.pool.did.${last.kind}`, { amount: amount(last.amount), ...(last.bill && parts(last.bill)) })}</p>)}
    </div>
  );
  const step = (id: string, title: string, body: string, buttons: { label: string; c: PoolCommand; main?: boolean }[]) => (
    <li key={id}><h3>{title}</h3><p>{body}</p>
      {buttons.length > 0 && <div className="ll-row">{buttons.map((b) => <Button key={b.label} variant={b.main ? 'primary' : undefined} onClick={() => run(id, b.c)}>{b.label}</Button>)}</div>}
      {answer(id)}</li>
  );

  const services = [...funding.staff, ...funding.benefit];
  const rows = scope === 'town' ? [...services, ...funding.income].map((x) => ({ id: x.name, name: x.name, n: x.town }))
    : scope === 'qld' ? [...services, ...funding.income.filter((x) => x.scope === 'Queensland')].map((x) => ({ id: x.name, name: x.name, n: x.year }))
      : [{ id: 'states', name: t('credits.pool.states'), n: funding.totals.states_royalties }, ...funding.income.filter((x) => x.scope === 'Australia').map((x) => ({ id: x.name, name: x.name, n: x.year }))];
  const total = rows.reduce((n, x) => n + x.n, 0);
  const most = Math.max(...rows.map((x) => x.n));
  const each = total / (scope === 'town' ? funding.population.town : scope === 'qld' ? funding.population.queensland : funding.population.australia);

  const benefit = funding.benefit_town * after;
  const inYear = funding.income.reduce((n, x) => n + (prices === 'low' && PRICED.includes(x.id) ? Math.round((x.town * 2) / 3) : x.town), 0);
  const y = year({ total: inYear, staff: funding.staff_town, benefit, people: funding.population.town, split, leaveRate: LEAVE[leave]!, giverRate: funding.leaving.giver_rate, giftShare: funding.leaving.gift_share, rate: funding.rate, careRate: funding.care_rate, publicBills: funding.use_total });
  return (
    <>
      <Header title={t('credits.pool')} intro={t('credits.pool.intro')} />
      <div className="ll-stack credits">
        <section className="credits-wallet" aria-labelledby="pool-now">
          <h2 id="pool-now">{t(pool.last.length > 1 ? 'credits.pool.now' : 'credits.pool.full')}</h2>
          <p className="credits-big credits-big--long">{amount(inPool(pool))}</p>
          <dl className="credits-sum credits-sum--plate">
            <div><dt><strong>{t('credits.pool.part.staff')}</strong><span>{t('credits.pool.part.staff.body')}</span></dt><dd>{amount(pool.parts.staff)}</dd></div>
            <div><dt><strong>{t('credits.pool.free')}</strong><span>{t('credits.pool.free.body')}</span></dt><dd>{amount(freeInPool(pool))}</dd></div>
          </dl>
        </section>
        <section className="ll-stack-s ll-measure" aria-labelledby="pool-free">
          <h2 id="pool-free">{t('credits.pool.free.title')}</h2>
          <dl className="credits-sum">{FREE.map((k) => <div key={k}><dt>{t(`credits.pool.part.${k}`)}</dt><dd>{amount(pool.parts[k])}</dd></div>)}</dl>
        </section>

        <section className="ll-stack-s ll-measure" aria-labelledby="pool-three">
          <h2 id="pool-three">{t('credits.pool.three')}</h2>
          <ol className="credits-steps">
            <li><h3>{t('credits.pool.three.staff')}</h3><p>{t('credits.pool.three.staff.body')}</p><p><strong>{t('credits.pool.ayear', { amount: whole(funding.staff_town) })}</strong></p></li>
            <li><h3>{t('credits.pool.three.benefit')}</h3><p>{t('credits.pool.three.benefit.body')}</p><p><strong>{t('credits.pool.ayear', { amount: whole(funding.benefit_town) })}</strong></p></li>
            <li><h3>{t('credits.pool.three.common')}</h3><p>{t('credits.pool.three.common.body')}</p><p><strong>{t('credits.pool.ayear', { amount: whole(funding.town_total) })}</strong></p></li>
          </ol>
        </section>

        <section className="ll-stack-s ll-measure" aria-labelledby="pool-follow">
          <h2 id="pool-follow">{t('credits.pool.follow')}</h2>
          <p>{t('credits.pool.follow.body')}</p>
          <dl className="credits-three" aria-live="polite">
            <div><dt>{t('credits.pool.inpool')}</dt><dd>{amount(inPool(pool))}</dd></div>
            <div><dt>{t('credits.pool.you')}</dt><dd>{amount(pool.wallets.you ?? 0)}</dd></div>
            <div><dt>{t('credits.pool.later')}</dt><dd>{amount(pool.wallets.later ?? 0)}</dd></div>
            <div><dt>{t('credits.pool.support')}</dt><dd>{amount(pool.wallets.support ?? 0)}</dd></div>
            <div><dt>{t('credits.pool.shop')}</dt><dd>{amount(pool.wallets.shop ?? 0)}</dd></div>
            <div><dt>{t('credits.pool.staff')}</dt><dd>{amount(pool.wallets.staff ?? 0)}</dd></div>
          </dl>
          <ol className="credits-steps">
            {step('offer', t('credits.pool.offer'), pool.offer === 0 ? t('credits.pool.offer.none') : t('credits.pool.offer.body', { amount: amount(SHARE) }),
              pool.offer === 0 ? [{ label: t('credits.pool.month'), c: { do: 'month', share: SHARE } }] : [{ label: t('credits.pool.take'), c: { do: 'take' }, main: true }, { label: t('credits.pool.leave'), c: { do: 'leave' } }, { label: t('credits.pool.give'), c: { do: 'give' } }])}
            {step('pay', t('credits.pool.pay'), t('credits.pool.pay.body', { amount: amount(PAY) }), [{ label: t('credits.pool.pay'), c: { do: 'pay_staff', amount: Math.min(PAY, pool.parts.staff) || PAY } }])}
            {step('project', t('credits.pool.project'), t('credits.pool.project.body', { amount: amount(BOOKS) }), [{ label: t('credits.pool.project'), c: { do: 'project', amount: BOOKS } }])}
            {step('work', t('credits.pool.work'), t('credits.pool.work.body', { amount: amount(billed(COOK)), ...parts(COOK) }), [{ label: t('credits.pool.work'), c: { do: 'work', bill: COOK } }])}
            {step('care', t('credits.pool.care'), t('credits.pool.care.body', { amount: amount(billed(CARE)), ...parts(CARE) }), [{ label: t('credits.pool.care'), c: { do: 'care', bill: CARE } }])}
            {step('buy', t('credits.pool.buy'), t('credits.pool.buy.body', { amount: amount(FOOD) }), [{ label: t('credits.pool.buy'), c: { do: 'buy', amount: FOOD } }])}
            {step('shop_pays', t('credits.pool.shoppays'), t('credits.pool.shoppays.body', { amount: amount(SHIFT) }), [{ label: t('credits.pool.shoppays'), c: { do: 'shop_pays', amount: SHIFT } }])}
            {step('shop_bill', t('credits.pool.shopbill'), pool.wallets.shop ? t('credits.pool.shopbill.body', { amount: amount(pool.wallets.shop) }) : t('credits.pool.shopbill.none'), [{ label: t('credits.pool.shopbill'), c: { do: 'shop_bill' } }])}
            {step('bill', t('credits.pool.bill'), t('credits.pool.bill.body', { amount: amount(POWER) }), [{ label: t('credits.pool.bill'), c: { do: 'bill', amount: POWER } }])}
            {step('swap', t('credits.pool.swap'), t('credits.pool.swap.body'), [{ label: t('credits.pool.swap.you'), c: { do: 'swap', who: 'you' } }, { label: t('credits.pool.swap.shop'), c: { do: 'swap', who: 'shop' } }])}
          </ol>
          {pool.last.length > 1 && <p className="credits-ok">{t('credits.pool.check', { created: amount(pool.created), held: amount(inPool(pool) + inWallets(pool)), ended: amount(pool.ended) })}</p>}
          {pool.last.length > 1 && <div><Button variant="quiet" onClick={() => { poolAgain(); setOn(''); setRefused(undefined); }}>{t('credits.pool.again')}</Button></div>}
        </section>

        <section className="ll-stack-s ll-measure" aria-labelledby="pool-price">
          <h2 id="pool-price">{t('credits.price')}</h2>
          <p>{t('credits.price.body')}</p>
          <WholePrice bill={{ now: cents(funding.bill.now), later: cents(funding.bill.later), support: cents(funding.bill.support) }} />
          <p className="credits-small">{t('credits.price.official')} <a href={funding.sources.ndia.url} target="_blank" rel="noreferrer">{funding.sources.ndia.name}</a></p>
          <PaperLink id="R3" />
        </section>

        <section className="ll-stack-s ll-measure" aria-labelledby="pool-fore">
          <h2 id="pool-fore">{t('credits.fore')}</h2>
          <p>{t('credits.fore.body')}</p>
          {!pool.forerunner && <div><Button onClick={() => run('join', { do: 'join', amount: THANKS })}>{t('credits.fore.join')}</Button></div>}
          {answer('join')}
          {pool.forerunner && (
            <Card>
              <p className="credits-fore"><Handshake aria-hidden /><strong>{t('credits.fore.mark')}</strong></p>
              <p>{t(pool.named ? 'credits.fore.shown' : 'credits.fore.private')}</p>
              <Switch label={t('credits.fore.roll')} checked={pool.named} onChange={(on) => run('roll', { do: 'roll', on })} />
            </Card>
          )}
          <ul className="credits-points">{(['same', 'voice', 'backed', 'until', 'swap'] as const).map((k) => <li key={k}>{t(`credits.fore.${k}`)}</li>)}</ul>
          <PaperLink id="E4" />
        </section>

        <section className="ll-stack-s ll-measure" aria-labelledby="pool-valves">
          <h2 id="pool-valves">{t('credits.pool.valves')}</h2>
          <p>{t('credits.pool.valves.body')}</p>
          <ol className="credits-steps">
            <li><h3>{t('credits.pool.valve.swap')}</h3><p>{t('credits.pool.valve.swap.body')}</p></li>
            <li><h3>{t('credits.pool.valve.pay')}</h3><p>{t('credits.pool.valve.pay.body')}</p></li>
          </ol>
          <Card>
            <dl className="credits-sum">
              <div><dt>{t('credits.pool.dollars')}<span>{t('credits.pool.dollars.body')}</span></dt><dd>{amount(pool.dollars)}</dd></div>
              <div><dt>{t('credits.pool.cover')}</dt><dd>{t('credits.pool.cover.of', { n: Math.floor(cover(pool) * 100) })}</dd></div>
            </dl>
            <p>{t('credits.pool.cover.note')}</p>
          </Card>
        </section>

        <section className="ll-stack-s ll-measure" aria-labelledby="pool-sources">
          <h2 id="pool-sources">{t('credits.pool.sources')}</h2>
          <p>{t('credits.pool.sources.body')}</p>
          <SegmentedControl label={t('credits.pool.scope')} value={scope} onChange={setScope} options={SCOPES.map((value) => ({ value, label: t(`credits.pool.scope.${value}`) }))} />
          <p>{t(`credits.pool.scope.${scope}.note`)}</p>
          <ul className="credits-bars">{rows.map((x) => <li key={x.id}><span>{x.name}</span><strong>{million(x.n)}</strong><i aria-hidden style={{ inlineSize: `${Math.max(1, (x.n / most) * 100)}%` }} /></li>)}</ul>
          <dl className="credits-sum"><div><dt>{t('credits.pool.total')}<span>{t('credits.pool.each', { amount: whole(each) })}</span></dt><dd>{million(total)}</dd></div></dl>
          <p className="credits-refused">{t('credits.pool.spent')}</p>
        </section>

        <section className="ll-stack-s ll-measure" aria-labelledby="pool-year">
          <h2 id="pool-year">{t('credits.pool.year')}</h2>
          <p>{t('credits.pool.year.body')}</p>
          <SegmentedControl label={t('credits.pool.after')} value={after} onChange={setAfter} options={AFTER.map((value) => ({ value, label: t(`credits.pool.after.${value}`) }))} />
          <p className="credits-small">{t('credits.pool.after.note')}</p>
          <SegmentedControl label={t('credits.pool.leavers')} value={leave} onChange={setLeave} options={LEAVE.map((_, value) => ({ value, label: t(`credits.pool.leavers.${value}`) }))} />
          <SegmentedControl label={t('credits.pool.prices')} value={prices} onChange={setPrices} options={(['now', 'low'] as const).map((value) => ({ value, label: t(`credits.pool.prices.${value}`) }))} />
          <Card>
            <dl className="credits-sum" aria-live="polite">
              <div><dt>{t('credits.pool.total')}</dt><dd>{million(y.all)}</dd></div>
              <div><dt>{t('credits.pool.three.staff')}</dt><dd>{million(funding.staff_town)}</dd></div>
              <div><dt>{t('credits.pool.three.benefit')}</dt><dd>{million(benefit)}</dd></div>
              <div><dt>{t('credits.pool.three.common')}</dt><dd>{million(inYear)}</dd></div>
              <div><dt>{t('credits.pool.out.work')}<span>{t('credits.pool.out.jobs', { count: Math.round(y.hours / (38 * 46)) })}</span></dt><dd>{whole(y.hours)}</dd></div>
              <div><dt>{t('credits.pool.out.each')}</dt><dd>{whole(y.each)}</dd></div>
              <div><dt>{t('credits.pool.out.left')}</dt><dd>{whole(y.left)}</dd></div>
              <div><dt>{t('credits.pool.out.given')}</dt><dd>{whole(y.given)}</dd></div>
              <div><dt>{t('credits.pool.out.care')}</dt><dd>{whole(y.careHours)}</dd></div>
              <div><dt>{t('credits.pool.out.bills')}</dt><dd>{million(funding.use_total)}</dd></div>
            </dl>
            <p>{t(y.over > 0 ? 'credits.pool.out.over' : 'credits.pool.out.under', { amount: formatNumber(Math.abs(y.over) / 1e6, { maximumFractionDigits: 1 }) })}</p>
          </Card>
          <p className="credits-small">{t('credits.pool.leavers.note')}</p>
        </section>
        <PaperLink id="T9" /><PaperLink id="T7" /><PaperLink id="T8" />
      </div>
    </>
  );
}
