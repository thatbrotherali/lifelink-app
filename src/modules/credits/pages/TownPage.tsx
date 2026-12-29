import { useState } from 'react';
import { formatNumber, useT } from '@/core';
import { Button, Card, Dialog } from '@/ui';
import { cash, cashCover, committed, created, DAY, faults, fullCover, outstanding, promised, retired, type Command, type Rule } from '../engine/rules';
import type { Entry } from '../engine/types';
import { amount, Header, PaperLink, Refused } from '../parts';
import { act, startAgain, usePractice } from '../practice';
import { actor, bookFor, cents, shopHolds, step } from '../town';

const TRIES = ['shops', 'resource', 'toomuch', 'stop'] as const;

export default function TownPage() {
  const t = useT();
  const { world } = usePractice();
  const s = world.state;
  const [said, setSaid] = useState<{ what: (typeof TRIES)[number]; text?: string; rule?: Rule }>();
  const [asking, setAsking] = useState(false);
  const [all, setAll] = useState(false);
  const percent = (n: number) => (Number.isFinite(n) ? formatNumber(Math.floor(n * 100) / 100, { style: 'percent' }) : t('credits.town.nothing'));
  const at = world.now + 1;

  const attempt = (what: (typeof TRIES)[number]) => {
    let list: Command[] = [];
    let text = '';
    if (what === 'shops') {
      list = shopHolds(s).map((x) => ({ do: 'swap', at, by: actor('shop', x.id), amount: x.holds }));
      text = list.length ? t('credits.try.shops.done', { amount: amount(list.reduce((n, c) => n + ('amount' in c ? c.amount : 0), 0)) }) : t('credits.try.shops.none');
    } else if (what === 'resource') {
      list = [{ do: 'resource', at, by: actor('treasury', 'trustee'), amount: cents(1_000) }];
      text = t('credits.try.resource.done', { reserve: amount(cents(600)), upkeep: amount(cents(200)), community: amount(cents(200)) });
    } else if (what === 'toomuch') {
      // Tried on a copy: bookings for more and more people, until the money no longer covers them.
      let copy = world;
      let n = 0;
      let rule: Rule | undefined;
      const day = Math.floor(world.now / DAY) + 1;
      while (!rule) {
        const next = step(copy, bookFor(`try-${n}`, `extra-${n}`, 'tree-planter', day, 8, at, ['tools']));
        if (next.result.ok) { copy = next.world; n++; } else rule = next.result.rule;
      }
      setSaid({ what, text: t('credits.try.toomuch.done', { count: n }), rule });
      return;
    } else {
      list = s.stopped ? [{ do: 'restart', at, by: actor('authority', 'integrity') }, { do: 'restart', at, by: actor('authority', 'council') }] : [{ do: 'stop', at, by: actor('authority', 'integrity') }];
      text = t(s.stopped ? 'credits.try.restart.done' : 'credits.try.stop.done');
    }
    const rule = act(...list);
    setSaid(rule ? { what, rule } : { what, text });
  };
  const wrong = faults(s);
  const { entries } = world;
  const shown = all ? entries : entries.slice(-8);
  return (
    <>
      <Header title={t('credits.town')} intro={t('credits.town.intro')} />
      <div className="ll-stack credits">
        <section className="ll-stack-s" aria-labelledby="town-sums">
          <h2 id="town-sums">{t('credits.town.sums')}</h2>
          <div className="credits-flow">
            <div data-kind="made"><span>{t('credits.town.created')}</span><strong>{amount(created(s))}</strong></div>
            <div data-kind="held"><span>{t('credits.town.held')}</span><strong>{amount(outstanding(s))}</strong></div>
            <div data-kind="gone"><span>{t('credits.town.retired')}</span><strong>{amount(retired(s))}</strong></div>
          </div>
          <p className={wrong.length ? 'credits-refused' : 'credits-ok'}>{t(wrong.length ? 'credits.town.wrong' : 'credits.town.right', { created: amount(created(s)), held: amount(outstanding(s)), retired: amount(retired(s)) })}</p>
        </section>
        <Card title={t('credits.town.behind')} className="ll-measure">
          <dl className="credits-sum">
            <div><dt>{t('credits.town.cash')}</dt><dd>{amount(cash(s))}</dd></div>
            <div><dt>{t('credits.town.promises')}<span>{t('credits.town.promises.body')}</span></dt><dd>{amount(promised(s))}</dd></div>
            <div><dt>{t('credits.town.owed')}<span>{t('credits.town.owed.body')}</span></dt><dd>{amount(outstanding(s) + committed(s))}</dd></div>
            <div><dt>{t('credits.town.cover')}<span>{t('credits.town.cover.body')}</span></dt><dd>{percent(cashCover(s))}</dd></div>
            <div><dt>{t('credits.town.full')}</dt><dd>{percent(fullCover(s))}</dd></div>
          </dl>
          {cashCover(s) < 1 && <p className="credits-refused">{t('credits.town.short')}</p>}
        </Card>
        <section className="ll-stack-s ll-measure" aria-labelledby="town-try">
          <h2 id="town-try">{t('credits.try')}</h2>
          {s.stopped && <p className="credits-refused">{t('credits.town.stopped')}</p>}
          <ul className="credits-tries">
            {TRIES.map((k) => (
              <li key={k}>
                <p>{t(k === 'stop' && s.stopped ? 'credits.try.restart.body' : `credits.try.${k}.body`)}</p>
                <Button onClick={() => attempt(k)}>{t(k === 'stop' && s.stopped ? 'credits.try.restart' : `credits.try.${k}`)}</Button>
                <div role="status">{said?.what === k && <>{said.text && <p className="credits-ok">{said.text}</p>}{said.rule && <Refused rule={said.rule} />}</>}</div>
              </li>
            ))}
          </ul>
        </section>
        <section className="ll-stack-s ll-measure" aria-labelledby="town-book">
          <h2 id="town-book">{t('credits.book')}</h2>
          <p>{t('credits.book.body')}</p>
          <ol className="credits-book" reversed start={entries.length}>{[...shown].reverse().map((e, i) => <li key={entries.length - i}><EntryLine entry={e} /></li>)}</ol>
          <div className="ll-row">{entries.length > 8 && <Button variant="quiet" onClick={() => setAll(!all)}>{t(all ? 'credits.book.less' : 'credits.book.all', { count: entries.length })}</Button>}<Button variant="quiet" onClick={() => setAsking(true)}>{t('credits.again')}</Button></div>
        </section>
        <PaperLink id="T2" /><PaperLink id="T6" /><PaperLink id="P2" />
      </div>
      {asking && <Dialog title={t('credits.again')} onClose={() => setAsking(false)} actions={<><Button onClick={() => setAsking(false)}>{t('common.cancel')}</Button><Button variant="primary" onClick={() => { startAgain(); setSaid(undefined); setAsking(false); }}>{t('credits.again.yes')}</Button></>}><p>{t('credits.again.body')}</p></Dialog>}
    </>
  );
}

/** One entry in plain words. It says what moved and why, and never who. */
function EntryLine({ entry: e }: { entry: Entry }) {
  const t = useT();
  const credits = e.lines.filter((l) => l.unit === 'credit' && l.amount > 0).reduce((n, l) => Math.max(n, l.amount), 0);
  const money = e.lines.filter((l) => l.unit === 'cash' && l.amount > 0).reduce((n, l) => n + l.amount, 0);
  return <>{t(`credits.entry.${e.type}`)}{credits > 0 && <strong> {t('credits.entry.credits', { amount: amount(credits) })}</strong>}{money > 0 && <span> {t('credits.entry.cash', { amount: amount(money) })}</span>}</>;
}
