/**
 * NOT BUILT. Nothing implements or calls this. It fixes the shape that a watch, ring or health app would
 * have to fit, so that a later version can add one without changing the journal.
 *
 * Rules for whoever builds it: only after the member connects a device themselves; readings go into the
 * private space and nowhere else; the member sees each reading as "from <device>" and can remove it; no
 * diagnosis; no body weight, calories or measurements.
 */
import type { Day } from './types';

export const WEARABLES_BUILT = false;

export type Reading =
  | { kind: 'sleep'; day: Day; hours: number }
  | { kind: 'movement'; day: Day; minutes: number };

export interface WearableSource {
  readonly id: string;
  /** As its maker calls it, shown beside every reading. */
  readonly deviceName: string;
  connect(): Promise<'connected' | 'refused' | 'unsupported'>;
  /** Also removes any access the device or its maker was given. */
  disconnect(): Promise<void>;
  read(from: Day, to: Day): Promise<Reading[]>;
}
