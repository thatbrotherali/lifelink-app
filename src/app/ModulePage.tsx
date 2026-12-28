import { useEffect, useState, type ComponentType } from 'react';
import { NavLink, Route, Routes, useLocation } from 'react-router';
import { useProfile, useT } from '@/core';
import type { LifeLinkModule, ModuleRoute } from '@/core/module';
import { ModuleBoundary, PageLoading } from './ErrorBoundary';
import { AreaTabs } from '@/ui';
import { NotFound } from './NotFound';
import { tabsOf } from './registry';

export function ModulePage({ module: m }: { module: LifeLinkModule }) {
  const t = useT();
  const { pathname } = useLocation();
  // Before there is a name, the other tabs would only lead back to the welcome.
  const tabs = useProfile() ? tabsOf(m) : [];
  return (
    <AreaTabs value={tabs.length > 0 && (
      <nav className="ll-area-tabs" aria-label={t('app.tabs', { name: t(tabs[0]!.nameKey) })}>
        {tabs.map((x) => <NavLink key={x.id} to={`/${x.id}`} end>{t(x.tabKey!)}</NavLink>)}
      </nav>
    )}>
    <Routes>
      {m.routes.map((r) => (
        // Keyed by address, so leaving a broken page clears its error.
        <Route key={r.path} path={r.path} element={<LazyPage key={pathname} route={r} name={t(m.nameKey)} />} />
      ))}
      <Route path="*" element={<NotFound />} />
    </Routes>
    </AreaTabs>
  );
}

/** Pages already downloaded. They open at once, without passing through a loading state. */
const ready = new WeakMap<ModuleRoute, ComponentType>();

const fetchPage = async (route: ModuleRoute): Promise<ComponentType> => {
  const page = (await route.load()).default;
  ready.set(route, page);
  return page;
};

/** Once the first screen is settled, fetches each module's front page, one at a time. */
export function preloadFrontPages(modules: LifeLinkModule[]): void {
  const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 500));
  const queue = modules.flatMap((m) => m.routes.filter((r) => r.path === '' || r.preload));
  const next = () => {
    const route = queue.shift();
    if (route) void fetchPage(route).catch(() => undefined).then(() => idle(next));
  };
  setTimeout(() => idle(next), 1000);
}

function LazyPage({ route, name }: { route: ModuleRoute; name: string }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <ModuleBoundary name={name} onRetry={() => setAttempt((n) => n + 1)}>
      <Loader key={attempt} route={route} />
    </ModuleBoundary>
  );
}

// Not React.lazy: that remembers a failed download, and holds its loading state for 300 ms.
function Loader({ route }: { route: ModuleRoute }) {
  const [state, setState] = useState<{ Page?: ComponentType; error?: unknown }>(() => ({ Page: ready.get(route) }));
  useEffect(() => {
    if (state.Page || state.error) return;
    let current = true;
    fetchPage(route).then(
      (Page) => current && setState({ Page }),
      (error: unknown) => current && setState({ error: error ?? new Error('The page did not load') }),
    );
    return () => {
      current = false;
    };
  }, [route, state]);
  if (state.error) throw state.error;
  return state.Page ? <state.Page /> : <PageLoading />;
}
