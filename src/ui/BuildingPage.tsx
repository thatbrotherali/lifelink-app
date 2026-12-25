import { useT } from '@/core/react';
import { PageHeader, Tag, type IconType } from './components';
import './building.css';

/** The honest page for a module that does not exist yet. Delete its use once the module is real. */
export function BuildingPage({
  icon: Icon,
  title,
  intro,
  planned,
}: {
  icon: IconType;
  title: string;
  intro: string;
  planned: { title: string; detail: string }[];
}) {
  const t = useT();
  return (
    <>
      <PageHeader title={title} intro={intro} actions={<Tag>{t('building.tag')}</Tag>} />
      <div className="ll-building">
        <div className="ll-building__notice">
          <span className="ll-building__ring"><Icon size={52} strokeWidth={1.75} aria-hidden /></span>
          <h2>{t('building.title')}</h2>
          <p>{t('building.body')}</p>
        </div>
        <ul className="ll-building__list">
          {planned.map((p) => (
            <li key={p.title}>
              <h3>{p.title}</h3>
              <p>{p.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
