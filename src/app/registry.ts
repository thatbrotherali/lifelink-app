import { registerModuleData } from '@/core/data';
import { registerStrings } from '@/core/i18n';
import type { AreaName, LifeLinkModule } from '@/core/module';
import { registerRecord } from '@/core/record';
import { registerAbilities } from '@/core/tools';
import ask from '@/modules/ask';
import community from '@/modules/community';
import create from '@/modules/create';
import learn from '@/modules/learn';
import market from '@/modules/market';
import me from '@/modules/me';
import messages from '@/modules/messages';
import news from '@/modules/news';
import record from '@/modules/record';
import safety from '@/modules/safety';
import services from '@/modules/services';
import wellbeing from '@/modules/wellbeing';
import works from '@/modules/works';
import { homeStores, homeStrings } from './home/data';
import { appStrings } from './strings';

/** The one list of modules. Adding a module means adding it here. */
export const modules: LifeLinkModule[] = [messages, learn, wellbeing, create, news, community, me, market, safety, services, ask, works, record].sort(
  (a, b) => a.order - b.order,
);

export const dockModules = modules.filter((m) => m.Dock);
export const mainModules = modules.filter((m) => (m.placement ?? 'main') === 'main');
/** Modules that share an area, as tabs. Empty when there is only one. */
export const tabsOf = (m: LifeLinkModule): LifeLinkModule[] => {
  const same = modules.filter((x) => x.tabKey && x.area === m.area);
  return same.length > 1 ? same : [];
};
export const areaOf = (pathname: string): AreaName => modules.find((m) => m.id === pathname.split('/')[1])?.area ?? 'home';
export const sosModule = modules.find((m) => m.placement === 'sos');
export const marketModule = modules.find((m) => m.placement === 'market');
/** The parts that LifeLink is for, side by side on Home. */
export const partModules = ['works', 'record', 'services', 'community'].flatMap((id) => modules.find((m) => m.id === id) ?? []);
export const askModule = modules.find((m) => m.placement === 'ask');
export const meModule = modules.find((m) => m.placement === 'me');

registerStrings('app', appStrings);
registerStrings('home', homeStrings);
registerModuleData({ id: 'home', nameKey: 'app.home', stores: homeStores });
for (const m of modules) {
  registerStrings(m.id, m.strings);
  registerModuleData(m);
  registerAbilities(m.id, m.tools, m.find);
  registerRecord(m.id, m.record);
}

/** Runs each module's `start`. One that fails does not stop the others. */
export function startModules(): void {
  for (const m of modules) {
    try {
      m.start?.();
    } catch (error) {
      console.error(`Module "${m.id}" failed to start`, error);
    }
  }
}
