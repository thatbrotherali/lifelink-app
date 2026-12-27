import { useSyncExternalStore } from 'react';
import type { InstallState, Platform } from './types';
import { createWebPlatform } from './web';

export type * from './types';

let current: Platform = createWebPlatform();

/** Device features. Always read through this object: `platform.share.share(...)`. */
export const platform: Platform = {
  get share() { return current.share; },
  get notifications() { return current.notifications; },
  get geolocation() { return current.geolocation; },
  get install() { return current.install; },
  get network() { return current.network; },
  get storage() { return current.storage; },
  get files() { return current.files; },
  get deviceCheck() { return current.deviceCheck; },
  get deviceSecret() { return current.deviceSecret; },
};

/** Replaces some or all device features. Call before the app renders (native shells) or in tests. */
export function setPlatform(replacement: Partial<Platform>): void {
  current = { ...current, ...replacement };
}

export function useOnline(): boolean {
  return useSyncExternalStore(platform.network.subscribe, platform.network.isOnline);
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(platform.install.subscribe, platform.install.getState);
}
export { updates, useUpdate } from './updates';
