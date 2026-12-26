import { ExternalLink } from 'lucide-react';
import { useT } from '@/core';
import { useOnline } from '@/platform';
import { Banner, Button, Dialog } from '@/ui';
import type { Notice } from '../types';
import { useNotices } from './hooks';

const NONE: Notice[] = [];

/** The only place in Learn with a link out of LifeLink. It says who, and opens a new tab: never a frame. */
export function LeaveDialog({
  url,
  provider,
  notices = NONE,
  onClose,
  onLeave,
}: {
  url: string;
  /** Missing for links found in a member's own file. */
  provider?: string;
  notices?: Notice[];
  onClose: () => void;
  onLeave?: () => void;
}) {
  const t = useT();
  const online = useOnline();
  const active = useNotices(notices);
  return (
    <Dialog
      title={t('learn.leave.title')}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>{t('learn.leave.stay')}</Button>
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
            <ExternalLink size={20} aria-hidden />{t('learn.leave.go')}
          </a>
        </>
      }
    >
      <div className="ll-stack-s">
        <p><strong>{provider ? t('learn.leave.to', { name: provider }) : t('learn.leave.toUnknown')}</strong></p>
        <p className="learn-address">{provider ? new URL(url).host : url}</p>
      </div>
      {!online && <Banner tone="warn">{t('learn.leave.offline')}</Banner>}
      {active.map((n) => <Banner key={n.id} tone="warn">{n.text}</Banner>)}
      {!provider && <Banner tone="warn">{t('learn.leave.unchecked')}</Banner>}
      <p>{t('learn.leave.body')}</p>
    </Dialog>
  );
}
