import type { ComponentProps } from 'react';
import { Banner, LeaveDialog as SharedDialog } from '@/ui';
import type { Notice } from '../types';
import { useNotices } from './hooks';

const NONE: Notice[] = [];

/** The shared dialog, with the provider's current notices. */
export function LeaveDialog({ notices = NONE, ...rest }: { notices?: Notice[] } & Omit<ComponentProps<typeof SharedDialog>, 'children'>) {
  return <SharedDialog {...rest}>{useNotices(notices).map((n) => <Banner key={n.id} tone="warn">{n.text}</Banner>)}</SharedDialog>;
}
