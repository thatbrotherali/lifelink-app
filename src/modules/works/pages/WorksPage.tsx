import { Hammer, Info, Link2, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { memberPlace, useStore, useT } from '@/core';
import { Button, ButtonLink, Card, EmptyState, ListRow, PageHeader } from '@/ui';
import { examples } from '../examples';
import { WorkRow } from '../parts/WorkRow';
import { helpers, isOver, loadBoard, merge, mine, works, type KnownWork } from '../store';
import '../works.css';

export default function WorksPage() {
  const t = useT();
  const known = useStore(works);
  const own = useStore(mine).entries;
  const people = useStore(helpers).entries;
  const country = useStore(memberPlace).entries.find((e) => e.key === 'now')?.value.country;
  const [board, setBoard] = useState<KnownWork[]>();
  const [example, setExample] = useState(false);
  useEffect(() => {
    let current = true;
    void loadBoard().then((b) => current && setBoard(b));
    return () => { current = false; };
  }, []);
  if (known.status === 'loading' || !board) return <PageHeader title={t('works.name')} />;
  const all = merge(known.entries.map((e) => e.value), board);
  const stateOf = (id: string) => own.find((e) => e.key === id)?.value.state;
  const yours = all.filter((k) => ['taken', 'finished', 'confirmed'].includes(stateOf(k.work.id) ?? ''));
  const posted = all.filter((k) => k.from === 'me');
  const open = all.filter((k) => k.from !== 'me' && !yours.includes(k) && !isOver(k.work) && (!country || !k.work.country || k.work.country === country));
  const waiting = (id: string) => people.filter((h) => h.key.startsWith(`${id}/`) && !h.value.claim.off).length;
  return (
    <>
      <PageHeader title={t('works.name')} intro={t('works.intro')}>
        <div className="works-actions"><ButtonLink to="/works/new" icon={Plus} variant="primary">{t('works.new')}</ButtonLink><ButtonLink to="/works/open" icon={Link2}>{t('works.open')}</ButtonLink></div>
      </PageHeader>
      <div className="ll-stack ll-measure">
        {yours.length > 0 && <Card title={t('works.yours')} flush className="works-list"><ul className="ll-list">{yours.map((k) => <WorkRow key={k.work.id} work={k.work} note={t(`works.mine.${stateOf(k.work.id)}`)} />)}</ul></Card>}
        {posted.length > 0 && <Card title={t('works.posted')} flush className="works-list"><ul className="ll-list">{posted.map((k) => <WorkRow key={k.work.id} work={k.work} note={k.work.closed ? t('works.closed') : t('works.down', { count: waiting(k.work.id), people: k.work.people })} />)}</ul></Card>}
        <section className="ll-stack-s" aria-labelledby="works-near">
          <h2 id="works-near">{t('works.near')}</h2>
          {!country && <p>{t('works.noPlace')} <Link to="/services/place">{t('works.choosePlace')}</Link></p>}
          {open.length > 0 ? <Card flush><ul className="ll-list">{open.map((k) => <WorkRow key={k.work.id} work={k.work} />)}</ul></Card> : (
            <EmptyState icon={Hammer} title={t('works.none')} action={!example && <Button onClick={() => setExample(true)}>{t('works.examples')}</Button>}><p>{t('works.none.body')}</p></EmptyState>
          )}
          {example && open.length === 0 && <Card flush><ul className="ll-list">{examples(t).map((k) => <WorkRow key={k.work.id} work={k.work} demo />)}</ul></Card>}
        </section>
        <Card flush><ul className="ll-list"><ListRow icon={Info} title={t('works.about')} detail={t('works.about.row')} to="/works/about" /></ul></Card>
      </div>
    </>
  );
}
