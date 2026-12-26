/** For an AI the member already pays for, or uses free, in its own app: a question with the way around LifeLink. */
import providers from './providers.json';
import { t } from '@/core';

export const apps = providers.apps;
export const handoffText = (question: string): string => t('ask.handoff.text', { question, app: providers.app });
