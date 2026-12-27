import { Copy, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useT } from '@/core';
import { platform } from '@/platform';
import { Button, useToast } from '@/ui';
import { QrCode } from '@/ui/qr/QrCode';
import { linkOf, MAX_QR } from '../signed';
import type { Signed } from '../types';

/** Sends something signed: with the device's share sheet, by copying, or as a code to scan. LifeLink sends nothing itself. */
export function Share({ signed, text, qrLabel }: { signed: Signed; text: string; qrLabel: string }) {
  const t = useT();
  const toast = useToast();
  const [link, setLink] = useState<string>();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let current = true;
    void linkOf(signed).then((l) => current && setLink(l));
    return () => { current = false; };
  }, [signed]);
  if (!link) return null;
  const share = async () => {
    const r = await platform.share.share({ text: `${text}\n${link}` });
    if (r === 'copied' || r === 'failed') toast(t(`works.share.${r}`));
  };
  return (
    <div className="ll-stack-s">
      <div className="ll-row">
        <Button variant="primary" icon={Share2} onClick={() => void share()}>{t('works.share')}</Button>
        <Button icon={Copy} onClick={() => void platform.share.copy(link).then((ok) => toast(t(ok ? 'works.share.copied' : 'works.share.failed')))}>{t('works.share.copy')}</Button>
        {link.length <= MAX_QR && <Button aria-expanded={shown} onClick={() => setShown(!shown)}>{t(shown ? 'works.share.hideQr' : 'works.share.qr')}</Button>}
      </div>
      {shown && <QrCode className="works-qr" text={link} label={qrLabel} />}
    </div>
  );
}
