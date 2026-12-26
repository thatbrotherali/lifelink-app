import { soundInterruption } from '@/core';

/** Short tones made on the device. Nothing plays unless the member switched sound on or chose sound signs. */
let context: AudioContext | undefined;

/** Call from a tap or key press: browsers allow sound only then. False when there is no sound here. */
export async function startSound(): Promise<boolean> {
  if (soundInterruption()) return false;
  try {
    context ??= new AudioContext();
    if (context.state !== 'running') {
      // Some browsers never answer when they will not play sound.
      await Promise.race([context.resume(), new Promise((r) => setTimeout(r, 1000))]);
    }
    return (context.state as AudioContextState) === 'running';
  } catch {
    return false;
  }
}

function tone(frequency: number, seconds: number, volume: number, type: OscillatorType = 'sine', delay = 0): void {
  // Silent during a call, an SOS and SOS quiet mode.
  if (context?.state !== 'running' || soundInterruption()) return;
  const from = context.currentTime + 0.01 + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  // Quick fades, so that tones do not click.
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(volume, from + 0.008);
  gain.gain.setValueAtTime(volume, from + seconds - 0.03);
  gain.gain.linearRampToValueAtTime(0, from + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(from);
  oscillator.stop(from + seconds);
}

export const effects = {
  count: (n: number) => tone(600 + (3 - n) * 80, 0.15, 0.15),
  right: () => tone(880, 0.12, 0.15),
  wrong: () => tone(260, 0.18, 0.12, 'square'),
  end: () => {
    tone(900, 0.16, 0.15, 'sine', 0.25);
    tone(700, 0.18, 0.15, 'sine', 0.43);
  },
};

/**
 * Focus with sounds: a high clear tone means press, a low buzz means hold back.
 * Returns when it can be heard, on the performance.now() clock, as far as the browser knows the delay.
 */
export function playSign(circled: boolean): number | undefined {
  if (context?.state !== 'running' || soundInterruption()) return undefined;
  if (circled) tone(150, 0.3, 0.2, 'sawtooth');
  else tone(1000, 0.3, 0.25);
  return performance.now() + 10 + (context.outputLatency || context.baseLatency || 0) * 1000;
}
