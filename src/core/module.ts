import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { StringTable } from './i18n';
import type { StoreDeclarations } from './storage';
import type { RecordFact } from './record';
import type { Ready } from './ready';
import type { Resume } from './resume';
import type { Need } from './needs';
import type { Tool } from './tools';

export interface ModuleRoute {
  /** Relative to "/<id>". "" is the front page. Parameters work as in React Router: "course/:courseId". */
  path: string;
  /** Loads the page only when it is opened: `() => import('./pages/FrontPage')`. */
  load: () => Promise<{ default: ComponentType }>;
  /** Fetched in the background after start-up, like a front page. For pages that are opened from Home. */
  preload?: boolean;
}

/** Each area has its own colour. "home" and "sos" are the shell's and SOS's. */
export type AreaName = 'home' | 'people' | 'news' | 'enjoy' | 'learn' | 'health' | 'market' | 'sos';

/** Something "Ask or find anything" can lead to. */
export interface Findable {
  title: string;
  detail?: string;
  to: string;
  /** Other words a member might type. */
  words?: string;
  /** What it helps with, the main thing first. See src/core/needs.ts. */
  needs?: Need[];
  /** A page for something that happened in someone's life. */
  event?: boolean;
  /** A number to call, as written in the list it comes from. */
  call?: string;
  /** What the number is for, when it is narrower than the title. */
  callFor?: string;
}

/** What every folder in src/modules default-exports from its index.ts. See docs/MODULE_GUIDE.md. */
export interface LifeLinkModule {
  /** Folder name, address ("/<id>") and prefix for text keys and stores. */
  id: string;
  nameKey: string;
  descriptionKey: string;
  icon: LucideIcon;
  area: AreaName;
  /** Lower comes first in navigation. */
  order: number;
  /** "building" shows a "Being built" tag wherever the module is listed. */
  status: 'building' | 'ready';
  /**
   * "main" (default) is listed in order; "sos", "me" and "market" have their own fixed place in the shell. "tab" stands beside
   * the main module of the same area, as a tab in its header. "ask" is reached from the search bar on every page, "home" from
   * Home.
   */
  placement?: 'main' | 'tab' | 'sos' | 'me' | 'market' | 'ask' | 'home';
  /** The label of the tab, for an area that has more than one module. */
  tabKey?: string;
  routes: ModuleRoute[];
  /** What the member can carry on with, for Home. Real state only, and nothing private: others may see Home. See src/core/resume.ts. */
  resume?: () => Promise<Resume[]>;
  /** For "Ask or find anything". Loaded when the member opens it, and searched on this device only. */
  find?: () => Promise<Findable[]>;
  /** What an AI may do here, on the member's request. See src/core/tools.ts. Public things only. */
  tools?: () => Promise<Tool[]>;
  /** Plain facts for "My record", read on this device only while that page is open. See src/core/record.ts. */
  record?: () => Promise<RecordFact[]>;
  /** Certificates held, or the weekly answer about being fit for work. Read when work is chosen. See src/core/ready.ts. */
  ready?: () => Promise<Ready>;
  /** Shown above everything on Home. Only for something that cannot wait, such as an open alert. */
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
