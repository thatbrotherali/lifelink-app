import { ArrowRight, Download, HandHelping, HardDrive, Headphones, LifeBuoy, LockKeyhole, MessageCircle, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { initials, resumes, settings, useCircle, useProfile, useSettings, useStore, useT, useVaultStatus, type Resume } from '@/core';
import { onCoreEvent } from '@/core/bus';
import { platform, useInstallState } from '@/platform';
import { Button, Card, Choice, ListRow, Ring, SeatFace, useDocumentTitle, useToast, type Tint } from '@/ui';
import { ModuleBoundary } from '../ErrorBoundary';
import { modules, moduleById, ringModules } from '../registry';
import { prefs } from './data';
import { SimpleHome } from './SimpleHome';
import './home.css';

const cards = modules.filter((m) => m.HomeCard && m.status === 'ready');
/** What a member may simply feel like. It stands beside what they need, not after it. */
const WISHES = [
  ['enjoy', Headphones, 'enjoy-soft', '/create'], ['contact', MessageCircle, 'people-soft', '/messages'],
  ['buy', ShoppingBag, 'health-soft', '/market'], ['event', LifeBuoy, 'help-soft', '/services/events'],
] as const;
/** Under "Pick up again", besides the one thing that comes next. */
const MOST = 3;

export default function Home() {
  const t = useT();
  useDocumentTitle(t('app.home'));
  const name = useProfile()!.name;
  const hour = useHour();
  const greeting = t(hour >= 5 && hour < 12 ? 'home.morning' : hour >= 12 && hour < 18 ? 'home.afternoon' : 'home.evening', { name: name.split(/\s+/)[0]! });
  const next = useResumes();
  const simple = useSettings().home === 'simple';
  if (simple) return <SimpleHome greeting={greeting} next={next?.[0]} />;
  return (
    <div className="home">
      <section className="home__circle">
        <h1 tabIndex={-1}>{greeting}</h1>
        <LinkRing />
        <Link to="/services" className="home__help"><LifeBuoy size={24} aria-hidden /><span>{t('home.help')}</span><ArrowRight size={20} className="ll-flip" aria-hidden /></Link>
      </section>
      <div className="home__rest">
        {cards.map((m) => { const HomeCard = m.HomeCard!; return <ModuleBoundary key={m.id} name={t(m.nameKey)} compact><HomeCard /></ModuleBoundary>; })}
        <section aria-labelledby="home-wish" className="ll-stack-s">
          <h2 id="home-wish" className="home__heading">{t('home.wish')}</h2>
          <ul className="ll-choices">{WISHES.map(([id, icon, tint, to]) => <Choice key={id} icon={icon} tint={tint} title={t(`home.wish.${id}`)} detail={id === 'buy' ? t('home.wish.buy.detail') : undefined} to={to} />)}</ul>
        </section>
        {next?.[0] && <Next what={next[0]} />}
        {next && next.length > 1 && (
          <section aria-labelledby="home-again">
            <h2 id="home-again" className="home__heading">{t('home.again')}</h2>
            <ul className="home__rows">{next.slice(1, 1 + MOST).map((r) => <Again key={r.to} what={r} />)}</ul>
          </section>
        )}
        <SetupCard />
        <div><Link to="/plan" className="home__plan">{t('home.plan')}</Link></div>
        <div><Button variant="quiet" onClick={() => { settings.set({ home: 'simple' }); window.scrollTo(0, 0); }}>{t('home.simple')}</Button></div>
      </div>
    </div>
  );
}

/** The member in the middle, linked to what their country and community hold. With very large text it is a list. */
function LinkRing() {
  const t = useT();
  const profile = useProfile()!;
  const people = useCircle();
  const large = useSettings().textSize >= 130;
  const unread = people.status === 'open' ? people.people.reduce((n, p) => n + (p.unread ?? 0), 0) : 0;
  const seats = ringModules.map(({ module: m, colour, labelKey }) => ({ m, colour, name: t(labelKey), unread: m.id === 'messages' ? unread : 0 }));
  if (large) {
    return (
      <nav aria-label={t('home.ring')}>
        <ul className="home__links">
          <li><Link to="/record"><strong>{t('record.name')}</strong></Link></li>
          {seats.map(({ m, name }) => <li key={m.id}><Link to={`/${m.id}`}><m.icon size={24} aria-hidden /><strong>{name}</strong></Link></li>)}
        </ul>
      </nav>
    );
  }
  return (
    <nav aria-label={t('home.ring')}>
      <Ring seats={seats.map(({ m, colour, name, unread: n }) => ({
        id: m.id, colour,
        node: (
          <Link to={`/${m.id}`} className="home__seat">
            <SeatFace name={name} style={{ background: `var(--${colour})` }} badge={n > 0 && <><span aria-hidden>{n}</span><span className="ll-visually-hidden">{t('home.unread', { count: n })}</span></>}>
              <m.icon size={30} strokeWidth={2.2} />
            </SeatFace>
          </Link>
        ),
      }))}>
        <Link to="/record">
          <span className="home__me" aria-hidden data-initials={initials(profile.name)} />
          <span>{t('record.name')}</span>
        </Link>
      </Ring>
    </nav>
  );
}

const tintOf = (id: string): Tint | undefined => {
  const area = moduleById(id)?.area;
  return !area || area === 'home' || area === 'sos' ? 'learn' : area;
};
type What = Resume & { module: string };

/** The one thing that matters most now. When nothing is waiting, there is nothing here. */
function Next({ what: w }: { what: What }) {
  const t = useT();
  return (
    <section className="home__next" aria-labelledby="home-next" data-why={w.why}>
      <h2 id="home-next">{t(`home.next.${w.why}`)}</h2>
      <Link to={w.to}>
        <span><strong>{w.title}</strong>{w.detail && <span>{w.detail}</span>}</span>
        <span className="home__go" aria-hidden><ArrowRight size={24} className="ll-flip" /></span>
      </Link>
    </section>
  );
}
function Again({ what: w }: { what: What }) {
  const Icon = moduleById(w.module)?.icon;
  return <ListRow icon={Icon} tint={tintOf(w.module)} title={w.title} detail={w.detail} to={w.to} />;
}

/** Looked up again whenever something is saved, here or in another tab. */
function useResumes(): What[] | undefined {
  const [list, setList] = useState<What[]>();
  const people = useCircle();
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const look = () => void resumes().then((l) => live && setList(l));
    look();
    const stop = onCoreEvent((e) => {
      if (e.type !== 'store-changed') return;
      clearTimeout(timer);
      timer = setTimeout(look, 150);
    });
    return () => { live = false; clearTimeout(timer); stop(); };
  }, [people]);
  return list;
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
        <ListRow icon={HandHelping} title={t('home.setup.together')} detail={t('home.setup.togetherDetail')} to="/record/helper" />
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
