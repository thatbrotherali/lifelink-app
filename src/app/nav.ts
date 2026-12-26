import type { Settings } from '@/core';
import type { LifeLinkModule } from '@/core/module';
import { mainModules } from './registry';

/** Areas in the phone's bottom bar. With large text only the first fits, and "All" leads to the rest. */
export const barModules = (textSize: Settings['textSize']): LifeLinkModule[] =>
  textSize >= 130 ? mainModules.slice(0, 1) : mainModules;
