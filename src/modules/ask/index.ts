import { Sparkles } from 'lucide-react';
import { lazy } from 'react';
import { t, type LifeLinkModule } from '@/core';
import { catchReturn } from './link';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'ask',
  nameKey: 'ask.name',
  descriptionKey: 'ask.description',
  icon: Sparkles,
  area: 'home',
  order: 5,
  placement: 'ask',
  status: 'ready',
  routes: [
    { path: '', load: () => import('./pages/AskPage') },
    { path: 'connect', load: () => import('./pages/ConnectPage') },
  ],
  Dock: lazy(() => import('./Dock')),
  find: async () => [
    { title: t('ask.bigger'), detail: t('ask.bigger.detail'), to: '/me/settings', words: 'letters text size bigger larger big read eyes dark light colours buttons' },
    { title: t('ask.connect'), detail: t('ask.name'), to: '/ask/connect', words: 'ai chatgpt claude gemini assistant key openrouter artificial intelligence' }],
  tools: async () => (await import('./tools')).tools,
  strings,
  // "link" says which AI; the key itself is private, and never put in an export file.
  stores: { link: 'standard', keys: 'private' },
  notExported: ['keys'],
  start() {
    catchReturn();
    let stop: (() => void) | undefined;
    void import('./browserTools').then((m) => { stop = m.offerToBrowser(); }).catch(() => undefined);
    return () => stop?.();
  },
  async deleteData() {
    (await import('./talk')).forget();
  },
};

export default module;
