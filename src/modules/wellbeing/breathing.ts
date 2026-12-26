import { soundInterruption } from '@/core';
/** Paced breathing without holding: gentle for most people. Seconds. */
export const PACES = { slow: { in: 4, out: 6 }, even: { in: 4, out: 4 } } as const;
export type Pace = keyof typeof PACES;
export const MINUTES = [1, 3, 5] as const;

export interface Moment {
  phase: 'in' | 'out';
  /** Whole seconds left in this breath in or out, never 0. */
  left: number;
  /** Seconds left of the exercise. */
  remaining: number;
}
/** undefined once it is finished. It ends after a full breath out, not in the middle of one. */
export function momentAt(seconds: number, pace: Pace, minutes: number): Moment | undefined {
  const p = PACES[pace];
  const round = p.in + p.out;
  const total = Math.ceil((minutes * 60) / round) * round;
  if (seconds < 0 || seconds >= total) return undefined;
  const at = seconds % round;
  const phase = at < p.in ? 'in' : 'out';
  return { phase, left: Math.ceil((phase === 'in' ? p.in : round) - at), remaining: Math.ceil(total - seconds) };
}

/** A quiet note that rises for "in" and falls for "out". Made on the device. */
export function softTone(): { play: (phase: 'in' | 'out', seconds: number) => void; stop: () => void } {
  let context: AudioContext | undefined;
  try {
    context = new AudioContext();
  } catch {
    /* no sound here: the exercise works without */
  }
  return {
    play(phase, seconds) {
      if (!context || soundInterruption()) return;
      const [from, to] = phase === 'in' ? [196, 262] : [262, 196];
      const now = context.currentTime;
      const note = context.createOscillator();
      const gain = context.createGain();
      note.frequency.setValueAtTime(from, now);
      note.frequency.linearRampToValueAtTime(to, now + seconds);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.05, now + seconds * 0.4);
      gain.gain.linearRampToValueAtTime(0, now + seconds * 0.95);
      note.connect(gain).connect(context.destination);
      note.start(now);
      note.stop(now + seconds);
    },
    stop: () => void context?.close().catch(() => undefined),
  };
}
