import { Hammer, Info, Link2, PencilLine, Plus, ScrollText } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { memberPlace, useStore, useT } from '@/core';
import { ButtonLink, Card, Choice, EmptyState, ListRow, PageHeader } from '@/ui';
import { EXAMPLE } from '../examples';
import { Invite } from '../parts/Invite';
import { WorkRow } from '../parts/WorkRow';
import { drafts, helpers, helperStage, isOver, loadBoard, merge, mine, organiserStage, works, type KnownWork } from '../store';
import '../works.css';

export default function WorksPage() {
  const t = useT();
  const known = useStore(works);
  const own = useStore(mine).entries;
  const people = useStore(helpers).entries;
  const draft = useStore(drafts).entries.find((e) => e.key === 'new')?.value;
  const country = useStore(memberPlace).entries.find((e) => e.key === 'now')?.value.country;
  const [board, setBoard] = useState<KnownWork[]>();
  useEffect(() => {
    let current = true;
    void loadBoard().then((b) => current && setBoard(b));
    return () => { current = false; };
  }, []);
  if (known.status === 'loading' || !board) return <PageHeader title={t('works.name')} />;
  const all = merge(known.entries.map((e) => e.value), board);
  const stageOf = (id: string) => helperStage(own.find((e) => e.key === id)?.value);
  const yours = all.filter((k) => k.from !== 'me' && !['free', 'off', 'offTold'].includes(stageOf(k.work.id)));
  const posted = all.filter((k) => k.from === 'me');
  const kept = all.filter((k) => k.from === 'link' && !yours.includes(k) && !isOver(k.work));
  const near = all.filter((k) => k.from === 'board' && !yours.includes(k) && !isOver(k.work) && (!country || !k.work.country || k.work.country === country));
  const downFor = (id: string) => people.filter((h) => h.key.startsWith(`${id}/`)).map((h) => h.value);
  const noteFor = (k: KnownWork) => {
    const down = downFor(k.work.id);
    const stage = organiserStage(k, down);
    return stage === 'closed' ? t('works.closed') : stage === 'early' || stage === 'full' ? t('works.down', { count: down.filter((h) => !h.claim.off).length, people: k.work.people }) : t(`works.stage.${stage}`);
  };
  const empty = !yours.length && !posted.length && !kept.length && !near.length;
  const group = (key: string, list: KnownWork[], note?: (k: KnownWork) => string) => list.length > 0 && (
    <Card title={t(key)} flush className="works-list"><ul className="ll-list">{list.map((k) => <WorkRow key={k.work.id} work={k.work} note={note?.(k)} />)}</ul></Card>
  );
  return (
    <>
      <PageHeader title={t('works.name')} intro={t('works.intro')}>
        {!empty && <div className="works-actions"><ButtonLink to="/works/new" icon={Plus} variant="primary">{t('works.new')}</ButtonLink><ButtonLink to="/works/open" icon={Link2}>{t('works.open')}</ButtonLink></div>}
      </PageHeader>
      <div className="ll-stack ll-measure">
        {draft && <Card flush><ul className="ll-list"><ListRow icon={PencilLine} tint="works-soft" title={t('works.draft')} detail={draft.value.title || undefined} to="/works/new" /></ul></Card>}
        {group('works.yours', yours, (k) => t(`works.mine.${stageOf(k.work.id)}`, { org: k.work.org }))}
        {group('works.posted', posted, noteFor)}
        {group('works.kept', kept)}
        {group('works.near', near)}
        {near.length === 0 && (
          <>
            <EmptyState icon={Hammer} title={t('works.none')}><p>{t('works.none.body')}</p></EmptyState>
            {empty && (
              <ul className="ll-choices works-first" data-large>
                <Choice icon={Plus} tint="works-soft" title={t('works.none.post')} to="/works/new" />
                <Choice icon={Link2} tint="works-soft" title={t('works.none.open')} to="/works/open" />
                <Choice icon={ScrollText} tint="works-soft" title={t('works.none.example')} to={`/works/item/${EXAMPLE}`} />
              </ul>
            )}
            <Invite />
          </>
        )}
        {!country && near.length > 0 && <p>{t('works.noPlace')} <Link to="/services/place">{t('works.choosePlace')}</Link></p>}
        <Card flush><ul className="ll-list"><ListRow icon={Info} title={t('works.about')} detail={t('works.about.row')} to="/works/about" /></ul></Card>
      </div>
    </>
  );
}
