import { formatNumber, type Translate } from '@/core';

export const clock = (seconds: number): string => {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export const spoken = (t: Translate, seconds: number): string => t('create.time', { minutes: Math.floor(seconds / 60), seconds: Math.floor(seconds % 60) });
export const megabytes = (bytes: number): string => `${formatNumber(bytes / 1_000_000, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
