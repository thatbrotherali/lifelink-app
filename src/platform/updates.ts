import { useSyncExternalStore } from 'react';

/** Whether a newer version is downloaded and waiting. The member decides when it starts. */
let state: { ready: boolean; dismissed: boolean } = { ready: false, dismissed: false };
let applyUpdate: (() => Promise<void>) | undefined;
const listeners = new Set<() => void>();
const set = (next: typeof state) => {
  state = next;
  for (const l of [...listeners]) l();
};

export const updates = {
  get: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** Called by the shell when the service worker reports a waiting version. */
  announce(apply: () => Promise<void>) {
    applyUpdate = apply;
    set({ ready: true, dismissed: false });
  },
  /** Hides the prompt until the next start. The update stays available in Settings. */
  dismiss: () => set({ ...state, dismissed: true }),
  /** Reloads the app into the new version. */
  apply: async () => applyUpdate?.(),
};

export const useUpdate = () => useSyncExternalStore(updates.subscribe, updates.get);
