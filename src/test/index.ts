import { registerModuleData } from '@/core/data';
import { registerStrings } from '@/core/i18n';
import type { LifeLinkModule } from '@/core/module';
import { vault } from '@/core/vault';

/** Registers a module's stores and text the way the shell does. Call it at the top of a test file. */
export function useModuleInTests(module: LifeLinkModule): void {
  registerModuleData(module);
  registerStrings(module.id, module.strings);
}

export const TEST_PASSCODE = 'correct horse battery';

/** Opens the private space, for tests that use private stores. Takes a moment, as in real life. */
export const openVaultInTests = () => vault.setUp(TEST_PASSCODE);
