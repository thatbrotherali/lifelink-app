import { useEffect, useState } from 'react';
import { useStore, useVaultStatus } from '@/core';
import { links, type Link } from './link';
import { useValue } from './observable';
import { pending, send, turns, type Turn } from './talk';

export interface Asking {
  turns: Turn[];
  link?: Link;
  /** The key of the member's AI cannot be read until they unlock. */
  locked: boolean;
  /** A question that waits for the key. */
  held?: string;
  working: boolean;
  waiting: ReturnType<typeof pending.get>;
  ask(question: string): void;
  openLock(): void;
  /** Goes on with LifeLink's own search, and leaves the AI alone until this page is opened again. */
  withoutAi(): void;
}
/** Everything "Ask or find" needs to ask a question. The question is never put in the address, where it would be kept. */
export function useAsk(): Asking & { showLock: boolean } {
  const { status, entries } = useStore(links);
  const vaultStatus = useVaultStatus();
  const list = useValue(turns);
  const waiting = useValue(pending);
  const [held, setHeld] = useState<string>();
  const [plain, setPlain] = useState(false);
  const [showLock, setShowLock] = useState(false);
  const saved = entries.find((e) => e.key === 'now')?.value;
  const link = plain ? undefined : saved;
  const ready = status !== 'loading' && vaultStatus !== 'loading';
  const locked = !!link?.needsKey && vaultStatus !== 'unlocked';
  useEffect(() => {
    if (!ready || locked || held === undefined) return;
    setHeld(undefined);
    void send(held, link);
  }, [ready, locked, held, link]);
  return {
    turns: list, link, locked, held, waiting, working: list.at(-1)?.status === 'working', showLock: locked && (showLock || held !== undefined),
    ask: (question) => { if (question.trim()) setHeld(question.trim()); },
    openLock: () => setShowLock(true),
    withoutAi: () => setPlain(true),
  };
}
