import type { CirclePerson } from '@/core/circle';
import type { StringTable, Translate } from '@/core/i18n';
import { getStore, type StoreDeclarations } from '@/core/storage';

export const homeStores: StoreDeclarations = { prefs: 'standard' };
export const prefs = getStore<boolean>('home', 'prefs');

const EXAMPLES = [['ben', 'moss'], ['mum', 'sand'], ['chidi', 'clay'], ['garden', 'steel'], ['lena', 'ice'], ['joseph', 'plum']] as const;
/** Made-up people, so that the circle can be tried before there is a server to meet real ones on. */
export const examplePeople = (t: Translate): CirclePerson[] =>
  EXAMPLES.map(([id, colour]) => ({ id, colour, name: t(`home.example.${id}`), to: `/messages/example/${id}`, demo: true, ...(id === 'garden' ? { group: true } : {}) }));

export const homeStrings: StringTable = {
  en: {
    'home.morning': 'Good morning, {name}',
    'home.afternoon': 'Good afternoon, {name}',
    'home.evening': 'Good evening, {name}',
    'home.everyone': 'Everyone',
    'home.locked': 'Unlock',
    'home.unread.one': '{count} new message',
    'home.unread.other': '{count} new messages',
    'home.examples': 'These people are made up. Yours appear here once you connect.',
    'home.examples.hide': 'Hide them',
    'home.example.ben': 'Ben Adeyemi',
    'home.example.mum': 'Mum',
    'home.example.chidi': 'Chidi Eze',
    'home.example.garden': 'Garden group',
    'home.example.lena': 'Lena Tran',
    'home.example.joseph': 'Joseph Okoro',
    'home.parts': 'You and your community',
    'home.again': 'Pick up again',
    'home.simple': 'Use big buttons instead',
    'home.full': 'Show the full Home',
    'home.simple.people': 'Call or message',
    'home.simple.people.detail': 'People you know',
    'home.simple.news': 'News',
    'home.simple.news.detail': 'From around the world',
    'home.simple.enjoy': 'Music and books',
    'home.simple.enjoy.detail': 'Listen, read, watch',
    'home.simple.learn': 'Learn',
    'home.simple.learn.detail': 'Short, free lessons',
    'home.simple.health': 'Health',
    'home.simple.health.detail': 'How you are, and help',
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
  },
};
