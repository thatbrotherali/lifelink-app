import { LifeBuoy } from 'lucide-react';
import { lazy } from 'react';
import { emergencyNumber, t, vault, type LifeLinkModule } from '@/core';
import { platform } from '@/platform';
import { history } from './alert';
import { details, readDetails, watchVault } from './details';
import { loadQuiet } from './quiet';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'safety',
  nameKey: 'safety.name',
  descriptionKey: 'safety.description',
  icon: LifeBuoy,
  area: 'sos',
  order: 90,
  status: 'ready',
  placement: 'sos',
  routes: [
    { path: '', load: () => import('./pages/SosPage') },
    { path: 'alert/:key', load: () => import('./pages/AlertPage') },
    { path: 'alert/:key/safe', load: () => import('./pages/SafePage') },
    { path: 'practice', load: () => import('./pages/PracticePage') },
    { path: 'setup', load: () => import('./pages/SetupPage') },
    { path: 'history', load: () => import('./pages/HistoryPage') },
    { path: 'about', load: () => import('./pages/AboutPage') },
  ],
  find: async () => (['practice', 'setup', 'history', 'about'] as const).map((p) => ({ title: t(`safety.${p}.title`), detail: t('safety.name'), to: `/safety/${p}`, words: 'sos emergency help quiet mode' })),
  HomeCard: lazy(() => import('./parts/HomeCard')),
  record: async () => (await import('./record')).record(),
  strings,
  // Not in the vault, on purpose: see sealed.ts. What they hold is encrypted with "key".
  stores: { key: 'standard', details: 'standard', history: 'standard', prefs: 'standard' },
  notExported: ['key', 'details', 'history'],
  start() {
    void emergencyNumber.load();
    void loadQuiet().catch(() => undefined);
    return watchVault();
  },
  async exportData() {
    if ((await details.count()) + (await history.count()) === 0) return undefined;
    // Readable without the passcode, but not handed out in a file without it.
    if (vault.getStatus() === 'locked') throw new Error('The private space is locked');
    const mine = await readDetails();
    return { details: mine && { ...mine, check: undefined }, history: (await history.list()).map((e) => e.value) };
  },
  async deleteData() {
    const mine = await readDetails().catch(() => undefined);
    if (mine?.check) await platform.deviceCheck.forget(mine.check);
  },
};

export default module;
