import { useEffect, useRef, useState } from 'react';
import { claimSound, soundInterruption } from '@/core';

/** A video on a page follows the same rules as music: one sound at a time, and none during a call or SOS. */
export function useVideoSound() {
  const video = useRef<HTMLVideoElement>(null);
  const release = useRef<() => void>(undefined);
  const [problem, setProblem] = useState<'kind' | 'call' | 'sos'>();
  const [stop] = useState(() => () => video.current?.pause());
  useEffect(() => () => release.current?.(), []);
  return {
    problem,
    setProblem,
    events: {
      ref: video,
      onPlay: () => {
        const free = claimSound(stop);
        if (!free) {
          stop();
          return setProblem(soundInterruption());
        }
        release.current = free;
        setProblem(undefined);
      },
      onPause: () => release.current?.(),
      onError: () => setProblem('kind'),
    },
  };
}
