import type { AdapterKind, Destination, ItemRef, LearningItem } from '../types';

/** One way of getting at learning material. Pages only use this, never a provider directly. */
export interface ProviderAdapter {
  readonly kind: AdapterKind;
  list(): Promise<LearningItem[]>;
  find(ref: ItemRef): Promise<LearningItem | undefined>;
  destination(ref: ItemRef): Promise<Destination | undefined>;
}

export const idOf = (ref: ItemRef): string => ref.slice(ref.indexOf(':') + 1);
