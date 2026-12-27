import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { alerts, emergencyNumber, type ChannelState } from './alerts';
import { t, type Translate } from './i18n';
import { session, type AccountState, type Profile } from './session';
import { settings, type Settings } from './settings';
import type { Store, StoreEntry } from './storage';
import { vault, type VaultStatus } from './vault';

export function useSettings(): Settings {
  return useSyncExternalStore(settings.subscribe, settings.get);
}

/** The translate function. Components using it re-render when the language changes. */
export function useT(): Translate {
  useSettings();
  return t;
}

export function useProfile(): Profile | undefined {
  return useSyncExternalStore(session.subscribe, session.getProfile);
}

const signedOut: AccountState = { status: 'signed-out' };
export function useAccount(): AccountState {
  return useSyncExternalStore(
    session.subscribe,
    () => session.getAccountProvider()?.getState() ?? signedOut,
  );
}

/** Whether SOS can send through a messaging module right now. */
export function useChannelState(): ChannelState {
  return useSyncExternalStore(alerts.subscribe, alerts.getChannelState);
}
/** True while SOS quiet mode is on: make no sound and do not vibrate. */
export function useQuiet(): boolean {
  return useSyncExternalStore(alerts.subscribe, alerts.isQuiet);
}
export function useEmergencyNumber(): string | undefined {
  useEffect(() => void emergencyNumber.load(), []);
  return useSyncExternalStore(emergencyNumber.subscribe, emergencyNumber.get);
}
/** The number is a guess from the device's clock or the member's place, not something they entered. */
export function useEmergencyGuessed(): boolean {
  return useSyncExternalStore(emergencyNumber.subscribe, emergencyNumber.isGuessed);
}

export function useVaultStatus(): VaultStatus {
  return useSyncExternalStore(vault.subscribe, vault.getStatus);
}

export type StoreState<T> =
  | { status: 'loading'; entries: StoreEntry<T>[] }
  | { status: 'ready'; entries: StoreEntry<T>[] }
  | { status: 'error'; entries: StoreEntry<T>[]; error: Error };

/** Lists a store and stays up to date as it changes, in this tab or another. */
export function useStore<T>(store: Store<T>): StoreState<T> {
  const [state, setState] = useState<StoreState<T>>({ status: 'loading', entries: [] });
  const vaultStatus = useVaultStatus();
  const latest = useRef(0);
  const load = useCallback(() => {
    const run = ++latest.current;
    store.list().then(
      (entries) => run === latest.current && setState({ status: 'ready', entries }),
      (error: Error) => run === latest.current && setState({ status: 'error', entries: [], error }),
    );
  }, [store]);
  useEffect(() => {
    load();
    const stop = store.subscribe(load);
    return () => {
      stop();
      latest.current++;
    };
  }, [load, store, vaultStatus]);
  return state;
}
