import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { StringTable } from './i18n';
import type { StoreDeclarations } from './storage';

export interface ModuleRoute {
  /** Relative to "/<id>". "" is the front page. Parameters work as in React Router: "course/:courseId". */
  path: string;
  /** Loads the page only when it is opened: `() => import('./pages/FrontPage')`. */
  load: () => Promise<{ default: ComponentType }>;
}

/** What every folder in src/modules default-exports from its index.ts. See docs/MODULE_GUIDE.md. */
export interface LifeLinkModule {
  /** Folder name, address ("/<id>") and prefix for text keys and stores. */
  id: string;
  nameKey: string;
  descriptionKey: string;
  icon: LucideIcon;
  /** Lower comes first in navigation. */
  order: number;
  /** "building" shows a "Being built" tag wherever the module is listed. */
  status: 'building' | 'ready';
  /** "main" (default) is listed in order; "sos", "me" and "market" have their own fixed place in the shell. */
  placement?: 'main' | 'sos' | 'me' | 'market';
  routes: ModuleRoute[];
  /** Shown on Home. Real state only; return null when there is nothing worth saying. */
  HomeCard?: ComponentType;
  /**
   * A small strip shown above the bottom bar on every page while the module has something running, such as
   * music. One line high. The shell keeps it clear of navigation and SOS. Return null when nothing runs.
   */
  Dock?: ComponentType;
  strings: StringTable;
  stores?: StoreDeclarations;
  /** Names of declared stores that hold keys, passwords or caches. The export file names them but leaves them out. */
  notExported?: string[];
  /** Runs once after start-up, whether or not the module is opened. May return a clean-up function. */
  start?: () => void | (() => void);
  /** Only for data kept outside declared stores; those are exported automatically. */
  exportData?: () => Promise<unknown>;
  /** Only for data kept outside declared stores; those are deleted automatically. */
  deleteData?: () => Promise<void>;
}
