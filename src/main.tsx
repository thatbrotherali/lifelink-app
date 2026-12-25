import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { registerSW } from 'virtual:pwa-register';
import './ui/tokens.css';
import './ui/base.css';
import './ui/components.css';
import { startAppearance } from './app/appearance';
import { App } from './app/App';
import { BootError } from './app/BootError';
import { preloadFrontPages } from './app/ModulePage';
import { modules, startModules } from './app/registry';
import { onCoreEvent } from './core/bus';
import { startIdleLock } from './core/idleLock';
import { session } from './core/session';
import { settings } from './core/settings';
import { vault } from './core/vault';
import { updates } from './platform';
import { ToastProvider } from './ui';

startAppearance();
const root = createRoot(document.getElementById('root')!);

async function boot() {
  try {
    await session.load();
    await vault.refresh();
  } catch (error) {
    console.error(error);
    root.render(<BootError />);
    return;
  }
  startIdleLock(() => settings.get().lockAfter, vault.lock);
  // Everything was deleted in another tab: start this one afresh too.
  onCoreEvent((e, remote) => {
    if (remote && e.type === 'wiped') location.reload();
  });
  startModules();
  preloadFrontPages(modules);
  root.render(
    <StrictMode>
      <HashRouter>
        <ToastProvider><App /></ToastProvider>
      </HashRouter>
    </StrictMode>,
  );
}
void boot();

const applyUpdate = registerSW({
  onNeedRefresh: () => updates.announce(() => applyUpdate(true)),
  onRegisteredSW(_url, registration) {
    if (!registration) return;
    // An installed app can stay open for days, so look for a new version now and then.
    setInterval(() => {
      if (navigator.onLine) registration.update().catch(() => undefined);
    }, 60 * 60_000);
  },
});
