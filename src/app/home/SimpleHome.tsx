import { BookOpen, Heart, Music, Newspaper, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { settings, useT } from '@/core';
import { Button } from '@/ui';
import { ModuleBoundary } from '../ErrorBoundary';
import { modules, sosModule } from '../registry';

const PLACES = [['people', 'messages', Phone], ['news', 'news', Newspaper], ['enjoy', 'create', Music], ['learn', 'learn', BookOpen], ['health', 'wellbeing', Heart]] as const;
const cards = modules.filter((m) => m.HomeCard);

/** Home as a few large buttons, for a first phone or for eyes that need it. A choice in Settings. */
export function SimpleHome({ greeting }: { greeting: string }) {
  const t = useT();
  return (
    <div className="home-simple">
      <h1 tabIndex={-1}>{greeting}</h1>
      {cards.map((m) => { const HomeCard = m.HomeCard!; return <ModuleBoundary key={m.id} name={t(m.nameKey)} compact><HomeCard /></ModuleBoundary>; })}
      <ul>
        {PLACES.map(([area, id, Icon]) => (
          <li key={id}>
            <Link to={`/${id}`} data-area={area}>
              <Icon size={44} strokeWidth={2.2} aria-hidden />
              <span><strong>{t(`home.simple.${area}`)}</strong><span>{t(`home.simple.${area}.detail`)}</span></span>
            </Link>
          </li>
        ))}
        {sosModule && <li><Link to={`/${sosModule.id}`} className="home-simple__sos">{t('app.sos')}</Link></li>}
      </ul>
      <div className="home-simple__end">
        <Button variant="quiet" onClick={() => settings.set({ home: 'circle' })}>{t('home.full')}</Button>
        <Link to="/works">{t('works.name')}</Link>
        <Link to="/record">{t('record.name')}</Link>
        <Link to="/market">{t('market.name')}</Link>
      </div>
    </div>
  );
}
