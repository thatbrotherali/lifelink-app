import type { StringTable } from '@/core/i18n';
import { getStore, type StoreDeclarations } from '@/core/storage';

export const homeStores: StoreDeclarations = { prefs: 'standard' };
export const prefs = getStore<boolean>('home', 'prefs');

export const homeStrings: StringTable = {
  en: {
    'home.morning': 'Good morning, {name}',
    'home.afternoon': 'Good afternoon, {name}',
    'home.evening': 'Good evening, {name}',
    'home.unread.one': '{count} new message',
    'home.unread.other': '{count} new messages',
    'home.ring': 'What you are linked to',
    'home.ring.services': 'Get help',
    'home.event': 'Has something happened?',
    'home.event.detail': 'Lost your home, a new baby, need work. Start here.',
    'home.next.waiting': 'Someone is waiting for you',
    'home.next.soon': 'Coming up',
    'home.next.unfinished': 'Carry on',
    'home.next.recent': 'Open again',
    'home.again': 'Pick up again',
    'home.simple': 'Use big buttons instead',
    'home.full': 'Show the full Home',
    'home.simple.help': 'Get help',
    'home.simple.help.detail': 'Home, money, food, law',
    'home.simple.people': 'Call or message',
    'home.simple.people.detail': 'People you know',
    'home.simple.works': 'Local works',
    'home.simple.works.detail': 'What needs doing near you',
    'home.simple.learn': 'Learn',
    'home.simple.learn.detail': 'Short, free lessons',
    'home.simple.health': 'Health',
    'home.simple.health.detail': 'How you are, and help',
    'home.simple.more': 'More',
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
