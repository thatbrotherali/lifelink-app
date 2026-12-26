import { onCoreEvent } from './bus';
import { newContactCode } from './contactCode';
import { settings } from './settings';
import { declareStores, getStore } from './storage';

export const AVATAR_COLOURS = ['ice', 'moss', 'clay', 'plum', 'sand', 'steel'] as const;
export type AvatarColour = (typeof AVATAR_COLOURS)[number];

export interface Profile {
  name: string;
  colour: AvatarColour;
  /** Random code shown on the LifeLink card. */
  contactCode: string;
  createdAt: string;
}

/**
 * An online account that a module adds, such as Matrix. The shell shows it in Me and Settings and
 * works fully without one.
 */
export interface AccountProvider {
  readonly id: string;
  /** i18n key for the name shown to the member. */
  readonly nameKey: string;
  getState(): AccountState;
  subscribe(listener: () => void): () => void;
  /** In-app path where the member signs in or manages the account, for example "/messages/account". */
  readonly managePath: string;
  signOut(): Promise<void>;
}
/** Return the same object until something changes (it is compared by identity). */
export type AccountState =
  | { status: 'signed-out' }
  | { status: 'connecting' }
  /** `hidden`: the member has not agreed to put the address on their LifeLink card. */
  | { status: 'signed-in'; address: string; hidden?: boolean }
  | { status: 'error'; messageKey: string };

declareStores('core', { profile: 'standard' });
const store = getStore<Profile>('core', 'profile');

let profile: Profile | undefined;
let provider: AccountProvider | undefined;
const listeners = new Set<() => void>();
const notify = () => {
  for (const l of [...listeners]) l();
};

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = [...(words[0] ?? '')][0] ?? '';
  const last = words.length > 1 ? ([...(words.at(-1) ?? '')][0] ?? '') : '';
  return (first + last).toLocaleUpperCase();
}

export const session = {
  async load(): Promise<void> {
    profile = await store.get('me');
    notify();
  },
  getProfile: (): Profile | undefined => profile,
  async create(input: { name: string; colour: AvatarColour }): Promise<Profile> {
    const next: Profile = {
      name: input.name.trim(),
      colour: input.colour,
      contactCode: newContactCode(),
      createdAt: new Date().toISOString(),
    };
    await store.put('me', next);
    profile = next;
    notify();
    return next;
  },
  async update(patch: Partial<Pick<Profile, 'name' | 'colour'>>): Promise<void> {
    if (!profile) throw new Error('No profile on this device');
    const next = { ...profile, ...patch };
    next.name = next.name.trim();
    await store.put('me', next);
    profile = next;
    notify();
  },
  getLanguage: (): string => settings.get().language,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** Called once by the module that owns accounts, from its `start()`. */
  registerAccountProvider(next: AccountProvider): () => void {
    provider = next;
    const stop = next.subscribe(notify);
    notify();
    return () => {
      stop();
      if (provider === next) provider = undefined;
      notify();
    };
  },
  getAccountProvider: (): AccountProvider | undefined => provider,
};

onCoreEvent((e, remote) => {
  if (remote && e.type === 'store-changed' && e.store === store.id) void session.load();
});
