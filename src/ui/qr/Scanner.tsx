import { useEffect, useRef, useState } from 'react';
import { useT } from '@/core';
import { Banner, Button, Dialog } from '../components';
import { createReader } from './read';

/** Looks for a LifeLink code with the camera. Ignores every other kind of code. */
export function Scanner({ title, body, denied, picture, accept, onCode, onClose }: {
  title: string;
  body: string;
  /** Shown when the camera cannot be used. */
  denied: string;
  /** Name of the camera picture, for screen readers. */
  picture: string;
  /** Which codes count. Without it, those that start with "lifelink:". */
  accept?: (code: string) => boolean;
  onCode: (code: string) => void;
  onClose: () => void;
}) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const report = useRef({ onCode, accept });
  useEffect(() => { report.current = { onCode, accept }; });
  useEffect(() => {
    let live = true;
    let stream: MediaStream | undefined;
    const run = async () => {
      const found = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      stream = found;
      if (!live) return found.getTracks().forEach((x) => x.stop());
      const el = video.current!;
      el.srcObject = found;
      await el.play();
      const read = await createReader();
      while (live) {
        const code = await read(el);
        if (code && live && (report.current.accept?.(code) ?? code.toLowerCase().startsWith('lifelink:'))) return report.current.onCode(code);
        await new Promise((next) => setTimeout(next, 200));
      }
    };
    run().catch(() => live && setFailed(true));
    return () => {
      live = false;
      stream?.getTracks().forEach((x) => x.stop());
    };
  }, []);
  return (
    <Dialog title={title} onClose={onClose} actions={<Button onClick={onClose}>{t('common.cancel')}</Button>}>
      {failed ? <Banner tone="warn" live>{denied}</Banner> : (
        <>
          <p>{body}</p>
          <video ref={video} className="ll-scan" muted playsInline aria-label={picture} />
        </>
      )}
    </Dialog>
  );
}
