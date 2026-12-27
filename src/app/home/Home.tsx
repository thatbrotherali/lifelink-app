import { Download, HardDrive, LockKeyhole, UserPlus } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { initials, settings, useCircle, useProfile, useSettings, useStore, useT, useVaultStatus, type CirclePerson } from '@/core';
import { platform, useInstallState } from '@/platform';
import { Button, Card, DemoTag, ListRow, useDocumentTitle, useToast } from '@/ui';
import { ModuleBoundary } from '../ErrorBoundary';
import { modules, partModules } from '../registry';
import { examplePeople, prefs } from './data';
import { SimpleHome } from './SimpleHome';
import './home.css';

const cards = modules.filter((m) => m.HomeCard && m.status === 'ready');
const rows = modules.filter((m) => m.HomeRow && m.status === 'ready');

export default function Home() {
  const t = useT();
  useDocumentTitle(t('app.home'));
  const name = useProfile()!.name;
  const hour = useHour();
  const greeting = t(hour >= 5 && hour < 12 ? 'home.morning' : hour >= 12 && hour < 18 ? 'home.afternoon' : 'home.evening', { name });
  if (useSettings().home === 'simple') return <SimpleHome greeting={greeting} />;
  return (
    <div className="home">
      <section className="home__circle">
        <h1 tabIndex={-1}>{greeting}</h1>
        <Circle />
      </section>
      <div className="home__rest">
        {cards.map((m) => { const HomeCard = m.HomeCard!; return <ModuleBoundary key={m.id} name={t(m.nameKey)} compact><HomeCard /></ModuleBoundary>; })}
        <nav aria-label={t('home.parts')}>
          <ul className="home__parts">
            {partModules.map((m) => <li key={m.id} data-part={m.id}><Link to={`/${m.id}`}><m.icon size={28} aria-hidden /><strong>{t(m.nameKey)}</strong></Link></li>)}
          </ul>
        </nav>
        <section aria-labelledby="home-again">
          <h2 id="home-again" className="home__heading">{t('home.again')}</h2>
          <ul className="home__rows">
            {rows.map((m) => { const HomeRow = m.HomeRow!; return <ModuleBoundary key={m.id} name={t(m.nameKey)} compact><HomeRow /></ModuleBoundary>; })}
          </ul>
        </section>
        <SetupCard />
        <div><Button variant="quiet" onClick={() => { settings.set({ home: 'simple' }); window.scrollTo(0, 0); }}>{t('home.simple')}</Button></div>
      </div>
    </div>
  );
}

const SEATS = 6;
/** Measures of the ring, in its own units: a square of 320. */
const RING = { size: 320, centre: 160, radius: 118 };
const LINKS = ['learn', 'health', 'enjoy', 'learn', 'people', 'health'];
const point = (seat: number, r = RING.radius) => {
  const angle = ((seat * 360) / SEATS - 90) * (Math.PI / 180);
  return { x: RING.centre + r * Math.cos(angle), y: RING.centre + r * Math.sin(angle) };
};

/** The people the member reaches most, linked in a ring. "Everyone" in the middle leads to all of them. */
function Circle() {
  const t = useT();
  const state = useCircle();
  const saved = useStore(prefs);
  if (saved.status === 'loading') return <div className="home__ring" />;
  const hidden = saved.entries.some((e) => e.key === 'examplesHidden' && e.value);
  const real = state.status === 'open' ? state.people.slice(0, SEATS) : [];
  const examples = state.status === 'none' && !hidden;
  const people: (CirclePerson | undefined)[] = examples ? examplePeople(t) : real;
  const seats = Array.from({ length: SEATS }, (_, i) => people[i]);
  return (
    <>
      <div className="home__ring">
        <svg viewBox={`0 0 ${RING.size} ${RING.size}`} aria-hidden>
          {LINKS.map((colour, i) => {
            const a = point(i);
            const b = point(i + 1);
            return <path key={i} d={`M${a.x} ${a.y}A${RING.radius} ${RING.radius} 0 0 1 ${b.x} ${b.y}`} style={{ stroke: `var(--${colour})` }} />;
          })}
        </svg>
        <Link to="/messages" className="home__everyone">
          {state.status === 'locked' ? <LockKeyhole size={30} aria-hidden /> : <UserPlus size={30} aria-hidden />}
          <span>{t(state.status === 'locked' ? 'home.locked' : 'home.everyone')}</span>
        </Link>
        <ul>
          {seats.map((p, i) => (
            <li key={p?.id ?? i} style={{ '--x': `${(point(i).x / RING.size) * 100}%`, '--y': `${(point(i).y / RING.size) * 100}%` } as CSSProperties}>
              {p ? <Seat person={p} /> : <span className="home__empty" aria-hidden />}
            </li>
          ))}
        </ul>
      </div>
      {examples && (
        <div className="home__examples">
          <DemoTag /><p>{t('home.examples')}</p>
          <Button variant="quiet" onClick={() => void prefs.put('examplesHidden', true)}>{t('home.examples.hide')}</Button>
        </div>
      )}
    </>
  );
}

function Seat({ person: p }: { person: CirclePerson }) {
  const t = useT();
  return (
    <Link to={p.to} className="home__person" data-group={p.group || undefined}>
      <span className="home__face" aria-hidden data-initials={initials(p.name)} style={{ background: p.group ? undefined : `var(--avatar-${p.colour})` }} />
      {(p.unread ?? 0) > 0 && <span className="home__unread"><span aria-hidden>{p.unread}</span><span className="ll-visually-hidden">{t('home.unread', { count: p.unread! })}</span></span>}
      <span className="home__name">{p.group ? p.name : p.name.split(/\s+/)[0]}</span>
    </Link>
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

function useHour(): number {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const timer = setInterval(() => setHour(new Date().getHours()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return hour;
}
