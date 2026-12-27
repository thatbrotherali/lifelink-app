import { ArrowRight, BookOpen, Hammer, Heart, Landmark, Phone, Search } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { settings, useT, type Resume } from '@/core';
import { Button } from '@/ui';
import { ModuleBoundary } from '../ErrorBoundary';
import { modules, sosModule } from '../registry';

const PLACES = [['help', 'services/events', 'help', Landmark], ['people', 'messages', 'people', Phone], ['works', 'works', 'works', Hammer], ['learn', 'learn', 'learn', BookOpen], ['health', 'wellbeing', 'health', Heart]] as const;
const cards = modules.filter((m) => m.HomeCard);

/** Home as a few large buttons, for a first phone or for eyes that need it. A choice in Settings. */
export function SimpleHome({ greeting, next }: { greeting: string; next?: Resume }) {
  const t = useT();
  return (
    <div className="home-simple">
      <h1 tabIndex={-1}>{greeting}</h1>
      <Link to="/find" className="home-simple__find"><Search size={28} strokeWidth={2.4} aria-hidden />{t('app.find')}</Link>
      {cards.map((m) => { const HomeCard = m.HomeCard!; return <ModuleBoundary key={m.id} name={t(m.nameKey)} compact><HomeCard /></ModuleBoundary>; })}
      {next && (
        <Link to={next.to} className="home-simple__next">
          <span><span>{t(`home.next.${next.why}`)}</span><strong>{next.title}</strong></span><ArrowRight size={30} aria-hidden className="ll-flip" />
        </Link>
      )}
      <ul>
        {PLACES.map(([key, to, colour, Icon]) => (
          <li key={key}>
            <Link to={`/${to}`} style={{ '--place': `var(--${colour})` } as CSSProperties}>
              <Icon size={44} strokeWidth={2.2} aria-hidden />
              <span><strong>{t(`home.simple.${key}`)}</strong><span>{t(`home.simple.${key}.detail`)}</span></span>
            </Link>
          </li>
        ))}
        {sosModule && <li><Link to={`/${sosModule.id}`} className="home-simple__sos">{t('app.sos')}</Link></li>}
      </ul>
      <nav className="home-simple__end" aria-label={t('home.simple.more')}>
        {(['record', 'community', 'news', 'create', 'market', 'me'] as const).map((id) => <Link key={id} to={`/${id}`}>{t(`${id}.name`)}</Link>)}
      </nav>
      <div><Button variant="quiet" onClick={() => settings.set({ home: 'circle' })}>{t('home.full')}</Button></div>
    </div>
  );
}
