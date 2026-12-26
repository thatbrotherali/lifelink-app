import { ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { useT } from '@/core';
import { useOnline } from '@/platform';
import { Banner, Button, Dialog } from './components';

/** The only way out of LifeLink to another website. It says who, and opens a new tab: never a frame. */
export function LeaveDialog({
  url,
  provider,
  children,
  onClose,
  onLeave,
}: {
  url: string;
  /** Missing for links found in a member's own file. */
  provider?: string;
  /** Anything else to know before going, such as a notice from the provider. */
  children?: ReactNode;
  onClose: () => void;
  onLeave?: () => void;
}) {
  const t = useT();
  const online = useOnline();
  return (
    <Dialog
      title={t('leave.title')}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>{t('leave.stay')}</Button>
          <a
            className="ll-button ll-button--primary"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              onLeave?.();
              // After the browser has followed the link: closing removes it from the page.
              setTimeout(onClose, 0);
            }}
          >
            <ExternalLink size={20} aria-hidden />{t('leave.go')}
          </a>
        </>
      }
    >
      <div className="ll-stack-s">
        <p><strong>{provider ? t('leave.to', { name: provider }) : t('leave.toUnknown')}</strong></p>
        <p className="ll-address">{provider ? new URL(url).host : url}</p>
      </div>
      {!online && <Banner tone="warn">{t('leave.offline')}</Banner>}
      {children}
      {!provider && <Banner tone="warn">{t('leave.unchecked')}</Banner>}
      <p>{t('leave.body')}</p>
    </Dialog>
  );
}
