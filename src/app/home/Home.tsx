import { Download, HardDrive, LockKeyhole, QrCode } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { formatDate, initials, useProfile, useStore, useT, useVaultStatus } from '@/core';
import type { LifeLinkModule } from '@/core/module';
import { platform, useInstallState } from '@/platform';
import { Button, Card, ListRow, RingsMark, Tag, useDocumentTitle, useToast } from '@/ui';
import { ModuleBoundary } from '../ErrorBoundary';
import { mainModules, modules } from '../registry';
import { prefs } from './data';
import './home.css';

export default function Home() {
  const t = useT();
  const profile = useProfile()!;
  useDocumentTitle(t('app.home'));
  const now = useNow();
  const hour = now.getHours();
  const greeting = hour >= 5 && hour < 12 ? 'home.morning' : hour >= 12 && hour < 18 ? 'home.afternoon' : 'home.evening';
  const cards = modules.filter((m) => m.HomeCard && m.status === 'ready');

  return (
    <div className="home">
      <div className="home__top">
        <section className="ll-card ll-card--plate home__plate">
          <div>
            <h1 tabIndex={-1}>{t(greeting, { name: profile.name })}</h1>
            <p>{formatDate(now, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
          <div className="home__rings">
            <RingsMark size="100%" strokeWidth={4.5} left="var(--plate-steel)" right="var(--plate-ice)" />
            <Link to="/me" className="home__ring home__ring--you">
              <span className="home__initials" aria-hidden data-initials={initials(profile.name)} />
              <span className="home__ring-name">{t('home.you')}</span>
              <span className="ll-visually-hidden">{t('home.youLabel')}</span>
            </Link>
            <Link to="/me/card" className="home__ring home__ring--card">
              <QrCode aria-hidden />
              <span className="home__ring-name">{t('home.connect')}</span>
              <span className="ll-visually-hidden">{t('home.connectLabel')}</span>
            </Link>
          </div>
        </section>
        <SetupCard />
      </div>

      {cards.length > 0 && (
        <section aria-labelledby="home-today" className="home__today">
          <h2 id="home-today" className="home__heading">{t('home.today')}</h2>
          <div className="ll-grid">
            {cards.map((m) => {
              const HomeCard = m.HomeCard!;
              return (
                <ModuleBoundary key={m.id} name={t(m.nameKey)} compact>
                  <HomeCard />
                </ModuleBoundary>
              );
            })}
          </div>
        </section>
      )}

      <section aria-labelledby="home-places">
        <h2 id="home-places" className="home__heading">{t('home.places')}</h2>
        <ul className="home__places">
          {mainModules.map((m) => <Place key={m.id} module={m} />)}
        </ul>
      </section>
    </div>
  );
}

function Place({ module: m }: { module: LifeLinkModule }) {
  const t = useT();
  const Icon = m.icon;
  return (
    <li>
      <Link to={`/${m.id}`} className="home__place">
        <span className="ll-icon-ring"><Icon size={20} aria-hidden /></span>
        <span className="home__place-text">
          <strong>{t(m.nameKey)}</strong>
          <span className="ll-muted">{t(m.descriptionKey)}</span>
          {m.status === 'building' && <span><Tag>{t('building.tag')}</Tag></span>}
        </span>
      </Link>
    </li>
  );
}

/** Only the steps that are really still open on this device. Disappears when none are left. */
function SetupCard() {
  const t = useT();
  const toast = useToast();
  const vaultStatus = useVaultStatus();
  const install = useInstallState();
  const saved = useStore(prefs);
  const [persistent, setPersistent] = useState<boolean>();
  useEffect(() => void platform.storage.isPersistent().then(setPersistent), []);

  if (saved.status === 'loading' || persistent === undefined) return null;
  if (saved.entries.some((e) => e.key === 'setupHidden' && e.value)) return null;
  const canInstall = install !== 'installed' && install !== 'insecure';
  if (vaultStatus !== 'unset' && !canInstall && persistent) return null;

  return (
    <Card
      flush
      className="home__setup"
      title={t('home.setup')}
      action={<Button variant="quiet" onClick={() => void prefs.put('setupHidden', true)}>{t('home.setup.hide')}</Button>}
    >
      <ul className="ll-list">
        {vaultStatus === 'unset' && (
          <ListRow icon={LockKeyhole} title={t('home.setup.passcode')} detail={t('home.setup.passcodeDetail')} to="/me/settings" />
        )}
        {canInstall && (
          <ListRow icon={Download} title={t('home.setup.install')} detail={t('home.setup.installDetail')} to="/me/settings" />
        )}
        {!persistent && (
          <ListRow
            icon={HardDrive}
            title={t('home.setup.persist')}
            detail={t('home.setup.persistDetail')}
            onClick={() =>
              void platform.storage.requestPersistence().then((ok) => {
                setPersistent(ok);
                toast(t(ok ? 'home.persist.yes' : 'home.persist.no'));
              })
            }
          />
        )}
      </ul>
    </Card>
  );
}

function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
