import { Copy, QrCode as QrIcon, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatDate, useT } from '@/core';
import { platform } from '@/platform';
import { Button, useToast } from '@/ui';
import { QrCode } from '@/ui/qr/QrCode';
import { linkOf, MAX_QR } from '../signed';
import type { Told, ToldHow } from '../store';
import type { Signed } from '../types';

/**
 * Passes something signed on: with the device's share sheet, by copying, or as a code to scan. LifeLink sends nothing
 * itself. It notes what the member pressed, and says no more than that.
 */
export function Share({ signed, text, qrLabel, label, main, told, onTold }: {
  signed: Signed;
  text: string;
  qrLabel: string;
  label?: string;
  /** The one thing to do now. */
  main?: boolean;
  told?: Told;
  onTold: (how: ToldHow) => void;
}) {
  const t = useT();
  const toast = useToast();
  const [link, setLink] = useState<string>();
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let current = true;
    void linkOf(signed).then((l) => current && setLink(l));
    return () => { current = false; };
  }, [signed]);
  if (!link) return null;
  const share = async () => {
    const r = await platform.share.share({ text: `${text}\n${link}` });
    if (r === 'shared') onTold('sent');
    if (r === 'copied') onTold('copied');
    if (r === 'copied' || r === 'failed') toast(t(`works.share.${r}`));
  };
  const copy = async () => {
    const ok = await platform.share.copy(link);
    if (ok) onTold('copied');
    toast(t(ok ? 'works.share.copied' : 'works.share.failed'));
  };
  const show = () => {
    if (!shown) onTold('shown');
    setShown(!shown);
  };
  const known = told && <p className="ll-muted ll-small">{t(`works.told.${told.how}`, { date: formatDate(told.at) })}</p>;
  const ways = (
    <div className="ll-stack-s">
      <div className="ll-row works-share">
        <Button variant={main ? 'primary' : 'secondary'} icon={Send} onClick={() => void share()}>{main && label ? label : t('works.share')}</Button>
        <Button variant="quiet" icon={Copy} onClick={() => void copy()}>{t('works.share.copy')}</Button>
        {link.length <= MAX_QR && <Button variant="quiet" icon={QrIcon} aria-expanded={shown} onClick={show}>{t(shown ? 'works.share.hideQr' : 'works.share.qr')}</Button>}
      </div>
      {shown && <QrCode className="works-qr" text={link} label={qrLabel} />}
    </div>
  );
  if (main) return <div className="ll-stack-s">{ways}{known}</div>;
  // Not the one thing to do now, so it is folded away. A code that is being shown stays.
  return (
    <div className="ll-stack-s">
      {known}
      <details className="ll-more" open={open || shown} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>{label ?? t(told ? 'works.share.again' : 'works.share')}</summary>
        {ways}
      </details>
    </div>
  );
}
