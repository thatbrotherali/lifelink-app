import { Copy as CopyIcon, FileDown, Send as SendIcon } from 'lucide-react';
import { useT } from '@/core';
import { platform } from '@/platform';
import { Button, useToast } from '@/ui';
import { QrCode } from '@/ui/qr/QrCode';
import { asFile, asLink, type Received } from '../carry';

/** Hands a Moment or a reply to the phone's own share choices. LifeLink never says "sent": it cannot know. */
export function Send({ what, words, onShared }: { what: Received; words: string; onShared?: () => void }) {
  const t = useT();
  const toast = useToast();
  const photo = what.is === 'moment' && what.copy.photo !== undefined;
  const link = photo ? '' : asLink(what);
  const pass = async () => {
    if (photo) {
      const file = new File([asFile(what)], 'lifelink-moment.txt', { type: 'text/plain' });
      if (!platform.share.canShareFile(file)) {
        platform.files.save(file.name, file);
        return onShared?.();
      }
      const outcome = await platform.share.shareFile(file);
      if (outcome === 'failed') toast(t('moments.failed'));
      if (outcome === 'shared') onShared?.();
      return;
    }
    const outcome = await platform.share.share({ text: words, url: link });
    if (outcome === 'copied') toast(t('moments.copied'));
    if (outcome === 'failed') toast(t('moments.failed'));
    if (outcome === 'shared' || outcome === 'copied') onShared?.();
  };
  return (
    <div className="ll-stack">
      <div className="ll-row"><Button variant="primary" icon={photo ? FileDown : SendIcon} onClick={() => void pass()}>{t(photo ? 'moments.send.file' : 'moments.send')}</Button></div>
      <p>{t(photo ? 'moments.send.file.how' : 'moments.send.how')}</p>
      {!photo && (
        <details className="ll-more">
          <summary>{t('moments.send.other')}</summary>
          <div className="ll-stack-s">
            <div><Button icon={CopyIcon} onClick={() => void platform.share.copy(link).then((ok) => toast(t(ok ? 'moments.copied' : 'moments.failed')))}>{t('moments.send.copy')}</Button></div>
            {link.length <= 900 ? <QrCode className="moment-qr" text={link} label={t('moments.send.qr')} /> : <p>{t('moments.send.long')}</p>}
          </div>
        </details>
      )}
    </div>
  );
}
