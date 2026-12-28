import { ChevronLeft, House, LayoutGrid, LockKeyhole, Search, WifiOff } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate, useNavigationType } from 'react-router';
import { interruptSound, useProfile, useSettings, useT, useVaultStatus, vault } from '@/core';
import { updates, useOnline, useUpdate } from '@/platform';
import { Avatar, Banner, Button, IconButton, RingsMark, useToast, type IconType } from '@/ui';
import { ModuleBoundary } from './ErrorBoundary';
import { barModules } from './nav';
import { areaOf, dockModules, fromHome, mainModules, marketModule, meModule, sosModule } from './registry';
import type { AreaName } from '@/core/module';
import './shell.css';

/** Side navigation or bottom bar. Very large text needs more room before a side column fits. */
function useWide(): boolean {
  const query = useSettings().textSize >= 150 ? '(min-width: 1024px)' : '(min-width: 768px)';
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setWide(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [query]);
  return wide;
}

/** `bare` (SOS or Get help opened during the welcome): no navigation, only a way back, and SOS. */
export function Shell({ bare, children }: { bare?: boolean; children: ReactNode }) {
  const t = useT();
  const wide = useWide();
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const how = useNavigationType();
  const first = useRef(true);
  const online = useOnline();
  // The simple Home is a page of large buttons and has its own SOS: nothing else belongs on it.
  const simple = useSettings().home === 'simple' && pathname === '/' && !bare;
  const area = areaOf(pathname);
  useNotificationTaps();
  // Whoever opens SOS needs to be heard and to hear.
  const onSos = sosModule !== undefined && pathname.startsWith(`/${sosModule.id}`);
  useEffect(() => (onSos ? interruptSound('sos') : undefined), [onSos]);

  // A new page starts at the top, with the screen reader on its heading.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (how !== 'POP') window.scrollTo(0, 0);
    const area = main.current;
    if (!area) return;
    const focusHeading = () => {
      const heading = area.querySelector('h1');
      heading?.focus({ preventScroll: true });
      return heading !== null;
    };
    if (focusHeading()) return;
    // The page is still loading: wait for its heading, unless the member has moved on meanwhile.
    area.focus({ preventScroll: true });
    const observer = new MutationObserver(() => {
      if (document.activeElement !== area || focusHeading()) observer.disconnect();
    });
    observer.observe(area, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname, how]);

  return (
    <div className={wide && !bare && !simple ? 'shell shell--wide' : 'shell'} data-area={area}>
      {/* Not a link: "#main" would be read as a page address. */}
      <button type="button" className="shell__skip" onClick={() => main.current?.focus()}>{t('app.skip')}</button>
      {simple ? null : bare ? <BareBar /> : wide ? <SideNav /> : <TopBar />}
      <main ref={main} tabIndex={-1} className="shell__main">
        {!online && (
          <p className="shell__offline" role="status"><WifiOff size={18} aria-hidden />{t('app.offline')}</p>
        )}
        <UpdatePrompt />
        <div className="ll-page">{children}</div>
      </main>
      {!bare && <div className="shell__bottom"><Docks />{!wide && !simple && <BottomBar />}</div>}
    </div>
  );
}

/** Strips such as the music player. Takes no room while empty. */
function Docks() {
  const t = useT();
  return (
    <div className="shell__dock">
      {dockModules.map((m) => {
        const Dock = m.Dock!;
        return <ModuleBoundary key={m.id} name={t(m.nameKey)} compact><Dock /></ModuleBoundary>;
      })}
    </div>
  );
}

function UpdatePrompt() {
  const t = useT();
  const update = useUpdate();
  const [busy, setBusy] = useState(false);
  if (!update.ready || update.dismissed) return null;
  return (
    <div className="shell__update">
      <Banner title={t('app.update.title')} live>
        <p>{t('app.update.body')}</p>
        <div className="ll-row">
          <Button variant="primary" disabled={busy} onClick={() => { setBusy(true); void updates.apply(); }}>
            {t('app.update.now')}
          </Button>
          <Button onClick={updates.dismiss}>{t('app.update.later')}</Button>
        </div>
      </Banner>
    </div>
  );
}

function useLock() {
  const t = useT();
  const toast = useToast();
  const unlocked = useVaultStatus() === 'unlocked';
  return {
    unlocked,
    lock: () => {
      vault.lock();
      toast(t('vault.lockedToast'));
    },
  };
}

export function SosLink() {
  const t = useT();
  return sosModule ? (
    <NavLink to={`/${sosModule.id}`} className="shell__sos"><span>{t('app.sos')}</span></NavLink>
  ) : null;
}

/** The same on every page: who you are, find anything, SOS. */
function TopBar() {
  const t = useT();
  const profile = useProfile();
  const { unlocked, lock } = useLock();
  return (
    <header className="shell__top">
      {profile && meModule && (
        <Link to={`/${meModule.id}`} className="shell__avatar" aria-label={t('app.me', { name: profile.name })}>
          <Avatar name={profile.name} colour={profile.colour} size={46} />
        </Link>
      )}
      <FindLink />
      {unlocked && <IconButton icon={LockKeyhole} label={t('vault.lockNow')} onClick={lock} />}
      <SosLink />
    </header>
  );
}

function FindLink() {
  const t = useT();
  return <Link to="/find" className="shell__find" aria-label={t('app.find')}><Search size={20} strokeWidth={2.4} aria-hidden /><span aria-hidden>{t('app.find')}</span></Link>;
}

function BareBar() {
  const t = useT();
  return (
    <header className="shell__top">
      <Link to="/" className="shell__brand"><ChevronLeft aria-hidden className="ll-flip" />{t('app.welcome.return')}</Link>
      {!useLocation().pathname.startsWith(`/${sosModule?.id}`) && <SosLink />}
    </header>
  );
}

function NavItem({ to, icon: Icon, label, end, area }: { to: string; icon: IconType; label: string; end?: boolean; area: AreaName }) {
  // An area can have more than one address: Community is part of People.
  const { pathname } = useLocation();
  const here = areaOf(pathname) === area && (area !== 'home' || fromHome(pathname));
  return (
    <li>
      <NavLink to={to} end={end} className="shell__item" data-area={area} data-here={here || undefined}>
        <span className="shell__item-icon"><Icon size={22} aria-hidden /></span>
        <span>{label}</span>
      </NavLink>
    </li>
  );
}

/** Always one tap away, and always behind a dividing line: ads and selling stay in there. */
function MarketItem() {
  const t = useT();
  return marketModule ? (
    <li className="shell__market">
      <NavLink to={`/${marketModule.id}`} className="shell__item" data-area="market">
        <span className="shell__item-icon"><marketModule.icon size={22} aria-hidden /></span>
        <span>{t(marketModule.nameKey)}</span>
      </NavLink>
    </li>
  ) : null;
}

function BottomBar() {
  const t = useT();
  const items = barModules(useSettings().textSize);
  return (
    <nav className="shell__bar" aria-label={t('app.nav')}>
      <ul className="shell__items">
        <NavItem to="/" end area="home" icon={House} label={t('app.home')} />
        {items.map((m) => <NavItem key={m.id} area={m.area} to={`/${m.id}`} icon={m.icon} label={t(m.nameKey)} />)}
        {items.length < mainModules.length && <NavItem to="/find" area="home" icon={LayoutGrid} label={t('app.all')} />}
        <MarketItem />
      </ul>
    </nav>
  );
}

function SideNav() {
  const t = useT();
  const profile = useProfile();
  const { unlocked, lock } = useLock();
  return (
    <header className="shell__side">
      <Link to="/" className="shell__brand">
        <RingsMark size={44} />
        <span>{t('common.appName')}</span>
      </Link>
      <FindLink />
      <nav aria-label={t('app.nav')}>
        <ul className="shell__items">
          <NavItem to="/" end area="home" icon={House} label={t('app.home')} />
          {mainModules.map((m) => <NavItem key={m.id} area={m.area} to={`/${m.id}`} icon={m.icon} label={t(m.nameKey)} />)}
          <MarketItem />
        </ul>
      </nav>
      <div className="shell__side-end">
        {unlocked && <Button variant="quiet" icon={LockKeyhole} onClick={lock}>{t('vault.lockNow')}</Button>}
        {profile && meModule && (
          <NavLink to={`/${meModule.id}`} className="shell__item shell__me">
            <Avatar name={profile.name} colour={profile.colour} size={36} />
            <span className="ll-visually-hidden">{t(meModule.nameKey)}: </span>
            <span className="shell__me-name">{profile.name}</span>
          </NavLink>
        )}
        <SosLink />
      </div>
    </header>
  );
}

/** The service worker asks an open window to show the page a notification belongs to. */
function useNotificationTaps() {
  const navigate = useNavigate();
  useEffect(() => {
    const sw = navigator.serviceWorker;
    if (!sw) return;
    const onMessage = (e: MessageEvent<{ type?: string; path?: string }>) => {
      if (e.data?.type === 'lifelink:navigate' && e.data.path?.startsWith('/')) void navigate(e.data.path);
    };
    sw.addEventListener('message', onMessage);
    return () => sw.removeEventListener('message', onMessage);
  }, [navigate]);
}
