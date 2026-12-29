import { BriefcaseBusiness, CircleHelp, FileText, Landmark, ShieldAlert, ShoppingBasket, Scale, UsersRound, Waves, BadgeCheck } from 'lucide-react';
import { useT } from '@/core';
import { ButtonLink, Card, ListRow } from '@/ui';
import { decisions, groups, papers } from '../content';
import { amount, Header, PaperLink } from '../parts';
import changes from '../content/changes.json';
import { usePractice } from '../practice';
import { jobs, ME, mine } from '../town';

export default function FrontPage() {
  const t = useT();
  const { world } = usePractice();
  const have = mine(world.state);
  const open = decisions.filter((d) => d.status !== 'settled').length;
  return (
    <>
      <Header front title={t('credits.name')} intro={t('credits.intro')} />
      <div className="ll-stack credits">
        <section className="credits-wallet" aria-labelledby="credits-wallet">
          <h2 id="credits-wallet">{t('credits.wallet')}</h2>
          <p className="credits-big">{amount(have)}</p>
          <p>{t(have > 0 ? 'credits.wallet.some' : world.entries.some((e) => e.type === 'created' && e.lines.some((l) => l.account === `person:${ME}`)) ? 'credits.wallet.spent' : 'credits.wallet.none')}</p>
          <div className="ll-row">
            <ButtonLink variant="primary" icon={have > 0 ? ShoppingBasket : BriefcaseBusiness} to={have > 0 ? '/credits/spend' : '/credits/shift'}>{t(have > 0 ? 'credits.spend' : 'credits.shift')}</ButtonLink>
            {have > 0 && <ButtonLink to="/credits/shift">{t('credits.shift.another')}</ButtonLink>}
          </div>
        </section>
        <section className="ll-stack-s ll-measure" aria-labelledby="credits-life">
          <h2 id="credits-life">{t('credits.life')}</h2>
          <ol className="credits-life">{([1, 2, 3, 4, 5] as const).map((n) => <li key={n}><span aria-hidden>{n}</span><p>{t(`credits.life.${n}`)}</p></li>)}</ol>
        </section>
        <Card flush>
          <ul className="ll-list">
            <ListRow icon={BriefcaseBusiness} tint="works-soft" title={t('credits.jobs')} detail={t('credits.jobs.row', { count: jobs.length })} to="/credits/jobs" />
            <ListRow icon={BadgeCheck} tint="learn-soft" title={t('credits.skills')} detail={t('credits.skills.row')} to="/skills" />
            <ListRow icon={Waves} tint="help-soft" title={t('credits.pool')} detail={t('credits.pool.row')} to="/credits/pool" />
            <ListRow icon={Landmark} tint="people-soft" title={t('credits.town')} detail={t('credits.town.row')} to="/credits/town" />
            <ListRow icon={ShieldAlert} tint="enjoy-soft" title={t('credits.cheat')} detail={t('credits.cheat.row')} to="/credits/cheat" />
            <ListRow icon={FileText} tint="learn-soft" title={t('credits.papers')} detail={t('credits.papers.row', { count: papers.length })} to="/credits/papers" />
            <ListRow icon={UsersRound} tint="news-soft" title={t('credits.groups')} detail={t('credits.groups.row', { count: groups.length })} to="/credits/groups" />
            <ListRow icon={Scale} tint="works-soft" title={t('credits.changes')} detail={t('credits.changes.row', { count: changes.length })} to="/credits/changes" />
            <ListRow icon={CircleHelp} tint="health-soft" title={t('credits.open')} detail={t('credits.open.row', { count: open })} to="/credits/open" />
          </ul>
        </Card>
        <section className="credits-truth ll-measure" aria-labelledby="credits-truth">
          <h2 id="credits-truth">{t('credits.truth')}</h2>
          <ul>{(['practice', 'law', 'proves', 'separate'] as const).map((k) => <li key={k}>{t(`credits.truth.${k}`)}</li>)}</ul>
          <PaperLink id="L4" /><PaperLink id="T3" />
        </section>
      </div>
    </>
  );
}
