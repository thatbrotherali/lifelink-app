import { useT } from '@/core';
import { Card, ListRow } from '@/ui';
import { groups, papers } from '../content';
import { Header } from '../parts';
import places from '../places.json';

export default function GroupsPage() {
  const t = useT();
  return (
    <>
      <Header title={t('credits.groups')} intro={t('credits.groups.intro')} />
      <div className="ll-stack credits">
        <Card flush><ul className="ll-list">{groups.map((g) => <ListRow key={g.id} title={g.name} detail={t('credits.groups.detail', { members: g.members.length, papers: papers.filter((p) => p.group === g.id).length })} to={`/credits/groups/${g.id}`} />)}</ul></Card>
        <section className="ll-stack-s ll-measure"><h2>{t('credits.groups.real')}</h2><p>{t('credits.groups.real.body')}</p><p><a href={places.sources} target="_blank" rel="noreferrer">{t('credits.groups.files')}</a></p></section>
      </div>
    </>
  );
}
