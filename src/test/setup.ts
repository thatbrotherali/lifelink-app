import 'fake-indexeddb/auto';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach } from 'vitest';
import { resetDatabaseForTests } from '@/core/db';
import { setMissingKeyHandler } from '@/core/i18n';
import { settings } from '@/core/settings';
import { vault } from '@/core/vault';

// jsdom has no WebCrypto of its own; Node's is the same API.
Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });

// Text that does not exist is a failure, not a warning.
setMissingKeyHandler((key) => {
  throw new Error(`Missing text for "${key}"`);
});

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  settings.reload();
  await resetDatabaseForTests();
  await vault.refresh();
});
afterEach(() => vault.lock());
