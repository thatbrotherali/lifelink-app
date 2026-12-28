import { useState } from 'react';
import { formatNumber, useT } from '@/core';
import { Button, Card, SegmentedControl } from '@/ui';
import funding from '../content/funding.json';
import { inPool, inWallets, PARTS, year, type PoolCommand, type PoolRefusal } from '../engine/pool';
import { amount, Header, PaperLink } from '../parts';
import { MONTH, poolAct, poolAgain, SHARE, split, usePool } from '../poolStore';
import { cents, jobById } from '../town';

const SCOPES = ['town', 'qld', 'au'] as const;
const LEAVE = [0, funding.leaving.left_rate, 0.25, 0.5] as const;
/** What moves with the world's prices. Rent for land and the state's own businesses do not. */
const PRICED = ['coal', 'gas', 'minerals', 'prrt'];
const COOK = Math.round(jobById('community-cook')!.casual_rate * 400);
const CARE_RATE = jobById('family-carer')!.casual_rate;
const CARE = Math.round(CARE_RATE * 400);
const FOOD = cents(85);
const POWER = cents(60);

export default function PoolPage() {
  const t = useT();
  const pool = usePool();
  const [refused, setRefused] = useState<{ on: string; why: PoolRefusal }>();
  const [on, setOn] = useState('');
  const [scope, setScope] = useState<(typeof SCOPES)[number]>('town');
  const [leave, setLeave] = useState(1);
  const [prices, setPrices] = useState<'now' | 'low'>('now');
  const whole = (n: number) => formatNumber(n, { maximumFractionDigits: 0 });
  const million = (n: number) => t('credits.pool.million', { n: formatNumber(n / 1e6, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) });

  const run = (id: string, c: PoolCommand) => { const why = poolAct(c); setRefused(why ? { on: id, why } : undefined); setOn(id); };
  const last = pool.last.at(-1);
  const answer = (id: string) => (
    <div role="status" className="credits-answer">
      {on === id && (refused?.on === id ? <p className="credits-refused">{t(`credits.pool.no.${refused.why}`)}</p> : last && <p className="credits-ok">{t(`credits.pool.did.${last.kind}`, { amount: amount(last.amount) })}</p>)}
    </div>
  );
  const step = (id: string, title: string, body: string, buttons: { label: string; c: PoolCommand }[]) => (
    <li key={id}><h3>{title}</h3><p>{body}</p>
      {buttons.length > 0 && <div className="ll-row">{buttons.map((b) => <Button key={b.label} onClick={() => run(id, b.c)}>{b.label}</Button>)}</div>}
      {answer(id)}</li>
  );

  const rows = scope === 'town' ? funding.income.map((x) => ({ id: x.id, name: x.name, n: x.town }))
    : scope === 'qld' ? funding.income.filter((x) => x.scope === 'Queensland').map((x) => ({ id: x.id, name: x.name, n: x.year }))
      : [{ id: 'states', name: t('credits.pool.states'), n: funding.totals.states_royalties }, ...funding.income.filter((x) => x.scope === 'Australia').map((x) => ({ id: x.id, name: x.name, n: x.year }))];
  const total = rows.reduce((n, x) => n + x.n, 0);
  const most = Math.max(...rows.map((x) => x.n));
  const each = scope === 'town' ? total / funding.population.town : scope === 'qld' ? funding.totals.queensland_per_person : funding.totals.australia_per_person;

  const inYear = funding.income.reduce((n, x) => n + (prices === 'low' && PRICED.includes(x.id) ? Math.round((x.town * 2) / 3) : x.town), 0);
  const y = year({ total: inYear, people: funding.population.town, split, leaveRate: LEAVE[leave]!, giverRate: funding.leaving.giver_rate, giftShare: funding.leaving.gift_share, rate: funding.rate, careRate: CARE_RATE, publicBills: funding.use_total });
  return (
    <>
      <Header title={t('credits.pool')} intro={t('credits.pool.intro')} />
      <div className="ll-stack credits">
        <section className="credits-wallet" aria-labelledby="pool-now">
          <h2 id="pool-now">{t('credits.pool.now')}</h2>
          <p className="credits-big credits-big--long">{amount(inPool(pool))}</p>
          {pool.created === 0 ? <p>{t('credits.pool.empty')}</p> : <dl className="credits-sum credits-sum--plate">{PARTS.map((k) => <div key={k}><dt>{t(`credits.pool.part.${k}`)}</dt><dd>{amount(pool.parts[k])}</dd></div>)}</dl>}
          {pool.month === 0 && <div><Button variant="primary" onClick={() => run('income', { do: 'income', amount: MONTH, share: SHARE })}>{t('credits.pool.income')}</Button></div>}
        </section>

        <section className="ll-stack-s ll-measure" aria-labelledby="pool-follow">
          <h2 id="pool-follow">{t('credits.pool.follow')}</h2>
          <p>{t('credits.pool.follow.body')}</p>
          <dl className="credits-three" aria-live="polite">
            <div><dt>{t('credits.pool.inpool')}</dt><dd>{amount(inPool(pool))}</dd></div>
            <div><dt>{t('credits.pool.you')}</dt><dd>{amount(pool.wallets.you ?? 0)}</dd></div>
            <div><dt>{t('credits.pool.shop')}</dt><dd>{amount(pool.wallets.shop ?? 0)}</dd></div>
          </dl>
          <ol className="credits-steps">
            {step('income', t('credits.pool.income'), t('credits.pool.income.body', { amount: amount(MONTH) }), [{ label: t('credits.pool.income'), c: { do: 'income', amount: MONTH, share: SHARE } }])}
            {step('offer', t('credits.pool.offer'), pool.month > 0 && pool.offer === 0 ? t('credits.pool.offer.none') : t('credits.pool.offer.body', { amount: amount(SHARE) }),
              pool.month > 0 && pool.offer === 0 ? [] : [{ label: t('credits.pool.take'), c: { do: 'take' } }, { label: t('credits.pool.leave'), c: { do: 'leave' } }, { label: t('credits.pool.give'), c: { do: 'give' } }])}
            {step('work', t('credits.pool.work'), t('credits.pool.work.body', { amount: amount(COOK) }), [{ label: t('credits.pool.work'), c: { do: 'work', amount: COOK } }])}
            {step('care', t('credits.pool.care'), t('credits.pool.care.body', { amount: amount(CARE) }), [{ label: t('credits.pool.care'), c: { do: 'care', amount: CARE } }])}
            {step('buy', t('credits.pool.buy'), t('credits.pool.buy.body', { amount: amount(FOOD) }), [{ label: t('credits.pool.buy'), c: { do: 'buy', amount: FOOD } }])}
            {step('shop_bill', t('credits.pool.shopbill'), pool.wallets.shop ? t('credits.pool.shopbill.body', { amount: amount(pool.wallets.shop) }) : t('credits.pool.shopbill.none'), [{ label: t('credits.pool.shopbill'), c: { do: 'shop_bill' } }])}
            {step('bill', t('credits.pool.bill'), t('credits.pool.bill.body', { amount: amount(POWER) }), [{ label: t('credits.pool.bill'), c: { do: 'bill', amount: POWER } }])}
          </ol>
          {pool.created > 0 && <p className="credits-ok">{t('credits.pool.check', { created: amount(pool.created), held: amount(inPool(pool) + inWallets(pool)) })}</p>}
          {pool.created > 0 && <div><Button variant="quiet" onClick={() => { poolAgain(); setOn(''); setRefused(undefined); }}>{t('credits.pool.again')}</Button></div>}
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
          <SegmentedControl label={t('credits.pool.leavers')} value={leave} onChange={setLeave} options={LEAVE.map((_, value) => ({ value, label: t(`credits.pool.leavers.${value}`) }))} />
          <SegmentedControl label={t('credits.pool.prices')} value={prices} onChange={setPrices} options={(['now', 'low'] as const).map((value) => ({ value, label: t(`credits.pool.prices.${value}`) }))} />
          <Card>
            <dl className="credits-sum" aria-live="polite">
              <div><dt>{t('credits.pool.total')}</dt><dd>{million(inYear)}</dd></div>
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
        <PaperLink id="T7" /><PaperLink id="T8" />
      </div>
    </>
  );
}
