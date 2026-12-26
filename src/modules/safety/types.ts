import type { DeviceCheckKey, Position } from '@/platform';

export interface Contact {
  id: string;
  name: string;
  /** As it is dialled: digits, with "+" in front if the member typed it. */
  phone?: string;
  /** Member ID in LifeLink Messages. */
  address?: string;
}
export interface Details {
  name: string;
  phone?: string;
  /** Short facts that help a helper, such as an illness or a language. */
  facts?: string;
  contacts: Contact[];
  /** Add a "geo:" link after the coordinates. */
  geoLink: boolean;
  /** The alert may go without confirmation, marked so. On unless the member switches it off. */
  allowUnconfirmed: boolean;
  check?: DeviceCheckKey;
  /**
   * False once the passcode that protected these details was removed: nobody can then say that the
   * person who sets a new passcode is the person described here.
   */
  trusted: boolean;
}
/** How it was confirmed. "none" is always shown to the people who receive the message. */
export type Confirmed = 'device' | 'passcode' | 'none';
export interface Confirmation {
  by: Confirmed;
  at: string;
}
export type Purpose = 'sos' | 'safe';
/** What LifeLink knows happened. Text: `safety.step.<what>`. */
export type StepKind = 'text' | 'call' | 'copied' | 'shared' | 'sent' | 'waiting' | 'failed' | 'no-conversation';
export interface Step {
  at: string;
  what: StepKind;
  purpose: Purpose;
  /** Contact names, as they were then. */
  to?: string[];
  contactId?: string;
  /** The message held a position. */
  position?: boolean;
}
export interface AlertRecord {
  ref: string;
  startedAt: string;
  test: boolean;
  quiet: boolean;
  confirmation: Confirmation;
  position?: Position;
  steps: Step[];
  safe?: Confirmation;
  endedAt?: string;
}
