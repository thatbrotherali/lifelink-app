import type { StringTable } from '@/core/i18n';
import { getStore, type StoreDeclarations } from '@/core/storage';

export const homeStores: StoreDeclarations = { prefs: 'standard' };
export const prefs = getStore<boolean>('home', 'prefs');

export const homeStrings: StringTable = {
  en: {
    'home.morning': 'Good morning, {name}',
    'home.afternoon': 'Good afternoon, {name}',
    'home.evening': 'Good evening, {name}',
    'home.you': 'You',
    'home.connect': 'Card',
    'home.connectLabel': 'Show your LifeLink card',
    'home.youLabel': 'Open your profile',
    'home.setup': 'Set up this device',
    'home.setup.hide': 'Hide',
    'home.setup.passcode': 'Set a passcode',
    'home.setup.passcodeDetail': 'Encrypts your private notes',
    'home.setup.install': 'Install LifeLink',
    'home.setup.installDetail': 'Opens from your home screen, like other apps',
    'home.setup.persist': 'Protect your saved data',
    'home.setup.persistDetail': 'Asks this device not to clear it when space is low',
    'home.persist.yes': 'This device will keep your data',
    'home.persist.no': 'This browser did not agree yet. Installing LifeLink usually helps.',
    'home.today': 'Today',
    'home.places': 'Places in LifeLink',
  },
};
