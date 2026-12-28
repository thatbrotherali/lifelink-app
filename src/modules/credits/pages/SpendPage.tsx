import { useState } from 'react';
import { useT } from '@/core';
import { Banner, Button, ButtonLink, Card, SegmentedControl, useToast } from '@/ui';
import type { Command, Rule } from '../engine/rules';
import { amount, Header, PaperLink, Refused } from '../parts';
import { act, usePractice } from '../practice';
import { acceptors, actor, cents, ME, mine, shops } from '../town';

const WAYS = ['shop', 'bill', 'cash'] as const;

export default function SpendPage() {
  const t = useT();
  const toast = useToast();
  const { world } = usePractice();
  const [way, setWay] = useState<(typeof WAYS)[number]>('shop');
  const [refused, setRefused] = useState<{ on: string; rule: Rule }>();
  const have = mine(world.state);
  const me = actor('member', ME);
  const run = (on: string, c: Command, said: string) => {
    const rule = act(c);
    setRefused(rule ? { on, rule } : undefined);
    if (!rule) toast(said);
  };
  const line = (on: string, name: string, price: number, button: string, label: string, c: Command, said: string) => (
    <li key={on}>
      <span>{name}</span><strong>{amount(price)}</strong><Button aria-label={label} onClick={() => run(on, c, said)}>{button}</Button>
      {refused?.on === on && <Refused rule={refused.rule} />}
    </li>
  );
  const half = Math.max(1, Math.floor(have / 2));
  return (
    <>
      <Header title={t('credits.spend')} intro={t('credits.spend.intro')} />
      <div className="ll-stack credits ll-measure">
        <p className="credits-have" aria-live="polite">{t('credits.have')} <strong>{amount(have)}</strong></p>
        {have === 0 && <Banner title={t(world.state.shifts['me-1'] ? 'credits.wallet.spent' : 'credits.wallet.none')}><ButtonLink variant="primary" to="/credits/shift">{t('credits.shift')}</ButtonLink></Banner>}
        <SegmentedControl label={t('credits.way')} value={way} onChange={(w) => { setWay(w); setRefused(undefined); }} options={WAYS.map((w) => ({ value: w, label: t(`credits.way.${w}`) }))} />
        <p>{t(`credits.way.${way}.body`)}</p>
        {way === 'shop' && shops.slice(0, 7).map((s) => (
          <Card key={s.id} title={s.name}>
            <ul className="credits-buy">{s.prices.map((p) => line(`${s.id}/${p.item}`, p.item, cents(p.price), t('credits.buy'), t('credits.buy.item', { item: p.item }),
              { do: 'spend', at: world.now + 1, by: me, id: `b-${world.entries.length}`, shop: s.id, amount: cents(p.price) }, t('credits.bought', { shop: s.name })))}</ul>
          </Card>
        ))}
        {way === 'bill' && acceptors.map((b) => (
          <Card key={b.id} title={b.name}>
            <ul className="credits-buy">{b.bills.map((x) => line(`${b.id}/${x.bill}`, x.bill, cents(x.amount), t('credits.payit'), t('credits.pay.item', { item: x.bill }),
              { do: 'bill', at: world.now + 1, by: me, body: b.id, amount: cents(x.amount) }, t('credits.billpaid')))}</ul>
          </Card>
        ))}
        {way === 'cash' && have > 0 && <Card><ul className="credits-buy">
          {line('all', t('credits.cash.all'), have, t('credits.swap'), t('credits.cash.all'), { do: 'swap', at: world.now + 1, by: me, amount: have }, t('credits.swapped'))}
          {line('half', t('credits.cash.half'), half, t('credits.swap'), t('credits.cash.half'), { do: 'swap', at: world.now + 1, by: me, amount: half }, t('credits.swapped'))}
        </ul></Card>}
        <div className="ll-row"><ButtonLink to="/credits/town">{t('credits.see')}</ButtonLink></div>
        <PaperLink id={way === 'bill' ? 'B5' : way === 'cash' ? 'T2' : 'P4'} />
      </div>
    </>
  );
}
