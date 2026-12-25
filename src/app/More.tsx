import { useProfile, useSettings, useT } from '@/core';
import { Avatar, Card, ListRow, PageHeader, Tag } from '@/ui';
import { barModules } from './nav';
import { mainModules, meModule, sosModule } from './registry';

/** Phones only have room for five items in the bar. Everything else is here. */
export function More() {
  const t = useT();
  const profile = useProfile()!;
  const inBar = barModules(useSettings().textSize);
  const Sos = sosModule?.icon;
  return (
    <>
      <PageHeader title={t('app.more')} intro={t('app.moreIntro')} />
      <Card flush className="ll-measure">
        <ul className="ll-list">
          {mainModules.filter((m) => !inBar.includes(m)).map((m) => (
            <ListRow
              key={m.id}
              icon={m.icon}
              title={t(m.nameKey)}
              detail={t(m.descriptionKey)}
              to={`/${m.id}`}
              end={m.status === 'building' && <Tag>{t('building.tag')}</Tag>}
            />
          ))}
          {meModule && (
            <ListRow
              start={<Avatar name={profile.name} colour={profile.colour} />}
              title={t(meModule.nameKey)}
              detail={t(meModule.descriptionKey)}
              to={`/${meModule.id}`}
            />
          )}
          {sosModule && Sos && (
            <ListRow
              start={<span className="ll-icon-ring ll-icon-ring--sos"><Sos size={20} aria-hidden /></span>}
              title={t(sosModule.nameKey)}
              detail={t(sosModule.descriptionKey)}
              to={`/${sosModule.id}`}
            />
          )}
        </ul>
      </Card>
    </>
  );
}
