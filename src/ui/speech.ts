/** Reading aloud, only with a voice that works on the device itself: other voices send the text to a company. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { claimSound } from '@/core/sound';

const LANGUAGE = 'en';
const speech = (): SpeechSynthesis | undefined => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : undefined);

function deviceVoice(): SpeechSynthesisVoice | undefined {
  const mine = (speech()?.getVoices() ?? []).filter((v) => v.localService && v.lang.toLowerCase().startsWith(LANGUAGE));
  return mine.find((v) => v.lang.replace('_', '-') === navigator.language) ?? mine.find((v) => v.default) ?? mine[0];
}

/** Browsers find their voices a moment after start. */
export function useDeviceVoice(): SpeechSynthesisVoice | undefined {
  const [voice, setVoice] = useState(deviceVoice);
  useEffect(() => {
    const s = speech();
    if (!s?.addEventListener) return;
    const look = () => setVoice(deviceVoice());
    look();
    s.addEventListener('voiceschanged', look);
    return () => s.removeEventListener('voiceschanged', look);
  }, []);
  return voice;
}

/** `read` answers false when sound must wait for a call, an SOS or quiet mode. Reading stops when the page changes. */
export function useReading(voice: SpeechSynthesisVoice | undefined) {
  const [reading, setReading] = useState(false);
  const current = useRef<{ stop: () => void } | undefined>(undefined);
  const stop = useCallback(() => current.current?.stop(), []);
  useEffect(() => stop, [stop]);
  const read = (parts: string[]): boolean => {
    const s = speech();
    if (!s || !voice || parts.length === 0) return false;
    stop();
    // The list is kept until the end: some browsers forget a text that nothing refers to, and then never say it is over.
    const queue = parts.map((text) => Object.assign(new SpeechSynthesisUtterance(text), { voice, lang: voice.lang }));
    let release: (() => void) | undefined;
    let ended = false;
    const mine = {
      stop: () => {
        if (ended) return;
        ended = true;
        if (current.current === mine) current.current = undefined;
        s.cancel();
        queue.length = 0;
        release?.();
        setReading(false);
      },
    };
    release = claimSound(mine.stop);
    if (!release) return false;
    current.current = mine;
    queue.at(-1)!.onend = mine.stop;
    for (const u of queue) u.onerror = mine.stop;
    for (const u of [...queue]) s.speak(u);
    setReading(true);
    return true;
  };
  return { reading, read, stop };
}
