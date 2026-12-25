import type { Settings } from '@/core';
import type { LifeLinkModule } from '@/core/module';
import { mainModules } from './registry';

/** Modules in the phone's bottom bar, between Home and More. Fewer when text is very large. */
export const barModules = (textSize: Settings['textSize']): LifeLinkModule[] =>
  mainModules.slice(0, textSize >= 150 ? 1 : 3);
