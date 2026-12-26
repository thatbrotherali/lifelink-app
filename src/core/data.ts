import { emit } from './bus';
import { encodeValue } from './codec';
import { wipeDatabase } from './db';
import { LOCAL_PREFIX, settings } from './settings';
import { session } from './session';
import { declareStores, declaredStores, getStore, type StoreDeclarations } from './storage';
import { vault } from './vault';

/** What a module tells the core about its data. The shell registers this from the module contract. */
export interface ModuleData {
  id: string;
  nameKey: string;
  stores?: StoreDeclarations;
  notExported?: string[];
  exportData?: () => Promise<unknown>;
  deleteData?: () => Promise<void>;
}

const modules = new Map<string, ModuleData>();

export function registerModuleData(m: ModuleData): void {
  declareStores(m.id, m.stores);
  modules.set(m.id, m);
}

export interface ExportFile {
  format: 'lifelink-export';
  version: 1;
  appVersion: string;
  exportedAt: string;
  /** False when the vault was locked or could not be read; `omitted` then lists what is missing. */
  complete: boolean;
  omitted: { store: string; reason: 'locked' | 'unreadable' }[];
  /** Stores left out on purpose because they hold keys or caches, whether or not the vault is open. */
  neverExported: string[];
  settings: unknown;
  modules: Record<string, { stores: Record<string, { key: string; value: unknown }[]>; extra?: unknown }>;
}

/**
 * Collects everything. Declared stores are included automatically; `exportData` adds whatever a
 * module keeps elsewhere. A store that cannot be read is listed, never silently dropped.
 */
export async function buildExport(): Promise<ExportFile> {
  const file: ExportFile = {
    format: 'lifelink-export',
    version: 1,
    appVersion: __APP_VERSION__,
    exportedAt: new Date().toISOString(),
    complete: true,
    omitted: [],
    neverExported: [],
    settings: settings.get(),
    modules: {},
  };
  for (const id of ['core', ...modules.keys()]) {
    const out: ExportFile['modules'][string] = { stores: {} };
    for (const name of declaredStores(id)) {
      const store = getStore<unknown>(id, name);
      if (modules.get(id)?.notExported?.includes(name)) {
        file.neverExported.push(store.id);
        continue;
      }
      if (store.privacy === 'private' && vault.getStatus() !== 'unlocked') {
        // An empty private store is not worth a warning.
        if ((await store.count()) > 0) file.omitted.push({ store: store.id, reason: 'locked' });
        continue;
      }
      try {
        out.stores[name] = (await encodeValue(await store.list())) as { key: string; value: unknown }[];
      } catch {
        const reason = store.privacy === 'private' && vault.getStatus() !== 'unlocked' ? 'locked' : 'unreadable';
        file.omitted.push({ store: store.id, reason });
      }
    }
    try {
      const extra = await modules.get(id)?.exportData?.();
      if (extra !== undefined) out.extra = await encodeValue(extra);
    } catch {
      file.omitted.push({ store: `${id}/extra`, reason: 'unreadable' });
    }
    if (Object.keys(out.stores).length || out.extra !== undefined) file.modules[id] = out;
  }
  file.complete = file.omitted.length === 0;
  return file;
}

export interface DeleteResult {
  /** Ids of modules whose own clean-up failed. The shared database is emptied regardless. */
  failed: string[];
}

/**
 * Deletes every LifeLink store, key, setting and cache on this device. The caller reloads the page
 * afterwards. Only LifeLink's own items are touched, because other sites may share the address.
 */
export async function deleteEverything(): Promise<DeleteResult> {
  const failed: string[] = [];
  // Modules first, while their stores and accounts still work.
  for (const m of modules.values()) {
    try {
      await m.deleteData?.();
    } catch {
      failed.push(m.id);
    }
  }
  try {
    await session.getAccountProvider()?.signOut();
  } catch {
    failed.push('account');
  }
  vault.lock();
  await wipeDatabase();
  for (const area of [localStorage, sessionStorage]) {
    for (const key of Object.keys(area)) if (key.startsWith(LOCAL_PREFIX)) area.removeItem(key);
  }
  await deleteCaches();
  emit({ type: 'wiped' });
  return { failed };
}

/**
 * Removes caches. While offline, the copy of the app itself (program files, no member data) stays,
 * otherwise LifeLink could not open again until the connection returns.
 */
async function deleteCaches(): Promise<void> {
  if (typeof caches === 'undefined') return;
  const scope = new URL('./', location.href).href;
  const offline = navigator.onLine === false;
  for (const name of await caches.keys()) {
    const ours = name.startsWith('lifelink') || name.endsWith(scope);
    if (ours && !(offline && name.includes('precache'))) await caches.delete(name);
  }
  if (!offline && 'serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration?.scope === scope) await registration.unregister();
  }
}
