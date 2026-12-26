import type { AdapterKind, Destination, ItemRef, LearningItem } from '../types';
import { carriedAdapter } from './carried';
import { importedAdapter } from './imported';
import { linkAdapter } from './link';
import type { ProviderAdapter } from './types';

/** `connected` is planned but not built: see connected.ts. */
const adapters: Record<Exclude<AdapterKind, 'connected'>, ProviderAdapter> = {
  link: linkAdapter,
  carried: carriedAdapter,
  imported: importedAdapter,
};
const adapterFor = (ref: ItemRef): ProviderAdapter | undefined =>
  adapters[ref.slice(0, ref.indexOf(':')) as keyof typeof adapters];

/** What can be browsed: LifeLink's own and reviewed lessons first, then other organisations. */
export async function listCatalogue(): Promise<LearningItem[]> {
  return [...(await carriedAdapter.list()), ...(await linkAdapter.list())];
}
export const findItem = async (ref: ItemRef): Promise<LearningItem | undefined> => adapterFor(ref)?.find(ref);
export const destinationOf = async (ref: ItemRef): Promise<Destination | undefined> => adapterFor(ref)?.destination(ref);
