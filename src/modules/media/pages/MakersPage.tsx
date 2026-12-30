import { useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, DemoTag, PageHeader } from '@/ui';
import { spoken } from '../parts/bits';
import { monthOf, used } from '../store';
import '../media.css';

/** Paper M1, worked example: what each person has a month, after running costs and the small makers' part. */
export const SHARE = 3.75;
const credits = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function MakersPage() {
  const t = useT();
  const { status, entries } = useStore(used);
  const mine = entries.filter((e) => e.value.month === monthOf()).map((e) => e.value).sort((a, b) => b.seconds - a.seconds);
  const total = mine.reduce((a, b) => a + b.seconds, 0);
  return (
    <>
      <PageHeader title={t('media.makers')} intro={t('media.makers.intro')} back={{ to: '/media', label: t('media.name') }} />
      <div className="ll-stack ll-measure media">
        <Banner tone="info" title={t('media.makers.practice')}><p>{t('media.makers.practice.body')}</p></Banner>
        <section className="ll-stack-s" aria-labelledby="makers-how">
          <h2 id="makers-how">{t('media.makers.how')}</h2>
          <ol className="media-rules">{[1, 2, 3, 4, 5].map((n) => <li key={n}><strong>{t(`media.makers.${n}`)}</strong> {t(`media.makers.${n}.body`)}</li>)}</ol>
        </section>
        {status === 'ready' && (
          <section className="ll-stack-s" aria-labelledby="makers-mine">
            <h2 id="makers-mine">{t('media.makers.mine')} <DemoTag /></h2>
            {total ? (
              <>
                <p>{t('media.makers.mine.body', { share: credits.format(SHARE) })}</p>
                <ul className="media-shares">{mine.map((m) => <li key={m.maker}><span>{m.maker}</span><span>{spoken(t, m.seconds)}</span><strong>{t('media.makers.credits', { amount: credits.format((m.seconds / total) * SHARE) })}</strong></li>)}</ul>
                <div><Button onClick={() => void Promise.all(entries.map((e) => used.delete(e.key))).catch(() => undefined)}>{t('media.makers.clear')}</Button></div>
              </>
            ) : <p>{t('media.makers.mine.none')}</p>}
            <p className="ll-muted">{t('media.makers.private')}</p>
          </section>
        )}
        <section className="ll-stack-s" aria-labelledby="makers-town">
          <h2 id="makers-town">{t('media.makers.town')}</h2>
          <ul className="media-shares">{([['budget', 1_800_000, 60], ['cost', 180_000, 6], ['small', 270_000, 9], ['use', 1_350_000, 45]] as const).map(([k, a, b]) => <li key={k}><span>{t(`media.makers.row.${k}`)}</span><span>{t('media.makers.col.person', { amount: credits.format(b) })}</span><strong>{a.toLocaleString('en')}</strong></li>)}</ul>
          <p>{t('media.makers.town.body')}</p>
          <p>{t('media.makers.limit')}</p>
          <div className="ll-row"><ButtonLink to="/credits/papers/M1">{t('media.makers.paper')}</ButtonLink><ButtonLink to="/credits/changes">{t('media.makers.changes')}</ButtonLink></div>
        </section>
      </div>
    </>
  );
}
