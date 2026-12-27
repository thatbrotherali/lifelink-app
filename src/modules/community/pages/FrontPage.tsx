import { FolderInput, Hammer, UsersRound } from 'lucide-react';
import { useStore, useT, type StoreEntry } from '@/core';
import { Banner, Button, ButtonLink, Choice, EmptyState, ListRow, PageHeader, useToast } from '@/ui';
import { addExamples, removeExamples } from '../demo';
import { items, NEW_KINDS, type Item, type Kind } from '../items';
import { ICONS, ItemRow } from '../parts/common';
import { momentOf } from '../time';
import '../community.css';

const startOf = ({ value: { content: c } }: StoreEntry<Item>) => (c.kind === 'event' ? momentOf(c.end ?? c.start, c.zone).getTime() : 0);

export default function FrontPage() {
  const t = useT();
  const toast = useToast();
  const { status, entries } = useStore(items);
  const demo = entries.some((e) => e.value.demo);
  const now = Date.now();
  const of = (kind: Kind) => entries.filter((e) => e.value.content.kind === kind).sort((a, b) => b.value.addedAt.localeCompare(a.value.addedAt));
  const events = of('event').sort((a, b) => startOf(a) - startOf(b));
  const past = events.filter((e) => startOf(e) < now);
  const attempt = (work: Promise<void>) => void work.catch(() => toast(t('community.failed')));
  const byKind: [Kind, StoreEntry<Item>[]][] = [['event', events.filter((e) => startOf(e) >= now)], ['offer', of('offer')], ['proposal', of('proposal')], ['poll', of('poll')]];
  const side = (
    <div className="ll-stack community-front__side">
      <section className="ll-stack-s">
        <h2>{t('community.new')}</h2>
        <ul className="ll-choices">
          {NEW_KINDS.map((k) => <Choice key={k} icon={ICONS[k]} tint="people-soft" title={t(`community.kind.${k}`)} to={`/community/new/${k}`} />)}
        </ul>
        <ul className="ll-list community-list"><ListRow icon={Hammer} tint="works-soft" title={t('community.works')} detail={t('community.works.detail')} to="/works" /></ul>
      </section>
      <section className="ll-stack-s">
        <h2>{t('community.receive')}</h2>
        <p className="ll-muted">{t('community.receive.detail')}</p>
        <div><ButtonLink icon={FolderInput} to="/community/add">{t('community.receive.go')}</ButtonLink></div>
      </section>
      <Banner title={t('community.honest.title')}><p>{t('community.honest.body')}</p></Banner>
    </div>
  );
  const lists = (
    <div className="ll-stack community-front__lists">
      {demo && (
        <Banner tone="warn" title={t('community.demo.on')}>
          <p>{t('community.demo.onDetail')}</p>
          <Button onClick={() => attempt(removeExamples())}>{t('community.demo.remove')}</Button>
        </Banner>
      )}
      {status === 'ready' && entries.length === 0 && (
        <EmptyState icon={UsersRound} title={t('community.empty')} action={<Button onClick={() => attempt(addExamples(t))}>{t('community.demo.show')}</Button>}>
          <p>{t('community.empty.detail')}</p>
        </EmptyState>
      )}
      {byKind.map(([kind, list]) => list.length > 0 && (
        <section key={kind} className="ll-stack-s">
          <h2>{t(`community.list.${kind}`)}</h2>
          <ul className="ll-list community-list">{list.map((e) => <ItemRow key={e.key} id={e.key} item={e.value} />)}</ul>
        </section>
      ))}
      {past.length > 0 && (
        <details className="community-past">
          <summary>{t('community.list.past', { count: past.length })}</summary>
          <ul className="ll-list community-list">{past.reverse().map((e) => <ItemRow key={e.key} id={e.key} item={e.value} />)}</ul>
        </details>
      )}
    </div>
  );
  return (
    <>
      <PageHeader title={t('community.name')} intro={t('community.intro')} />
      <div className="community-front">
        {/* A new member first sees what can be done here. After that, their own things come first. */}
        {entries.length > 0 ? <>{lists}{side}</> : <>{side}{lists}</>}
      </div>
    </>
  );
}
