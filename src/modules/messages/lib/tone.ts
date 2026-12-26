import { alerts } from '@/core';

/** A soft two-note ring, made on the device. Browsers may keep it silent until the page has been touched. */
export function startTone(kind: 'incoming' | 'outgoing'): () => void {
  let context: AudioContext;
  try {
    context = new AudioContext();
  } catch {
    return () => undefined;
  }
  const notes = kind === 'incoming' ? [523, 659] : [392];
  const loudness = kind === 'incoming' ? 0.12 : 0.04;
  const ring = () => {
    if (alerts.isQuiet()) return navigator.vibrate?.(0); // SOS quiet mode: the member may be hiding.
    notes.forEach((frequency, i) => {
      const at = context.currentTime + i * 0.28;
      const note = context.createOscillator();
      const gain = context.createGain();
      note.frequency.value = frequency;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(loudness, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.6);
      note.connect(gain).connect(context.destination);
      note.start(at);
      note.stop(at + 0.65);
    });
    if (kind === 'incoming') navigator.vibrate?.([200, 100, 200]);
  };
  ring();
  const timer = setInterval(ring, 3000);
  return () => {
    clearInterval(timer);
    if (kind === 'incoming') navigator.vibrate?.(0);
    void context.close().catch(() => undefined);
  };
}
