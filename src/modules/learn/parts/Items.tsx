import { Link } from 'react-router';
import { formatDate, useT, type Translate } from '@/core';
import { Tag } from '@/ui';
import { pathOf } from '../paths';
import type { LearningItem, Licence } from '../types';
import { useNotices } from './hooks';

export const timeText = (t: Translate, minutes: number | null): string | undefined =>
  minutes === null ? undefined : minutes >= 120 ? t('learn.hours', { count: Math.round(minutes / 60) }) : t('learn.minutes', { count: minutes });

export function ItemList({ items }: { items: LearningItem[] }) {
  return <ul className="learn-items">{items.map((i) => <ItemRow key={i.ref} item={i} />)}</ul>;
}

function ItemRow({ item }: { item: LearningItem }) {
  const t = useT();
  const notices = useNotices(item.notices);
  const facts = [t(`learn.kind.${item.kind}`), timeText(t, item.minutes), item.level === 'children' && t('learn.level.children')];
  return (
    <li>
      <Link to={pathOf(item.ref)} className="learn-item">
        <strong>{item.title}</strong>
        <span className="learn-item__summary">{item.summary}</span>
        <span className="learn-item__facts">
          <span>{item.provider}</span>
          <span>{facts.filter(Boolean).join(', ')}</span>
        </span>
        {(item.offline || notices.length > 0) && (
          <span className="learn-item__tags">
            {item.offline && <Tag tone="ok">{t('learn.item.where.offline')}</Tag>}
            {notices.map((n) => <Tag key={n.id}>{n.short}</Tag>)}
          </span>
        )}
      </Link>
    </li>
  );
}

/** A licence address is shown as text, not as a link: links that leave LifeLink go through LeaveDialog. */
export function LicenceText({ licence }: { licence: Licence }) {
  return (
    <>
      {licence.name}
      {licence.note && <span className="learn-facts__note">{licence.note}</span>}
      {licence.url && <span className="learn-facts__note learn-address">{licence.url.replace(/^https?:\/\//, '')}</span>}
    </>
  );
}

export function ItemFacts({ item }: { item: LearningItem }) {
  const t = useT();
  const rows: [string, React.ReactNode][] = [
    [t('learn.item.provider'), item.provider],
    [t('learn.item.type'), t(`learn.kind.${item.kind}`)],
    [t('learn.item.level'), t(`learn.level.${item.level}`)],
    [t('learn.item.time'), timeText(t, item.minutes) ?? t('learn.item.timeUnknown')],
    [t('learn.item.language'), item.language],
    ...(item.country ? [[t('learn.item.country'), item.country] as [string, string]] : []),
    [t('learn.item.cost'), t(`learn.item.cost.${item.cost}`)],
    [t('learn.item.signIn'), t(`learn.signIn.${item.signIn}`)],
    [t('learn.item.where'), t(item.offline ? 'learn.item.where.offline' : 'learn.item.where.online')],
    [t('learn.item.licence'), <LicenceText key="l" licence={item.licence} />],
    [t('learn.item.attribution'), item.attribution],
    ...(item.checked ? [[t('learn.item.checked'), formatDate(item.checked)] as [string, string]] : []),
  ];
  return <Facts rows={rows} />;
}

export function Facts({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="learn-facts">
      {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}
