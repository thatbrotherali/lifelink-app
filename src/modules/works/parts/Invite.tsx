import { Copy, Send } from 'lucide-react';
import { useT } from '@/core';
import { platform } from '@/platform';
import { Button, Card, useToast } from '@/ui';

/** Words for a local group. The member sees them first, and sends them. */
export function Invite() {
  const t = useT();
  const toast = useToast();
  const text = t('works.invite.text', { link: `${location.origin}${location.pathname}#/works` });
  const send = async () => {
    const r = await platform.share.share({ text });
    if (r === 'copied' || r === 'failed') toast(t(`works.share.${r}`));
  };
  return (
    <Card title={t('works.invite')}>
      <div className="ll-stack-s">
        <p>{t('works.invite.body')}</p>
        <blockquote className="works-invite">{text}</blockquote>
        <div className="ll-row">
          <Button icon={Send} onClick={() => void send()}>{t('works.share')}</Button>
          <Button variant="quiet" icon={Copy} onClick={() => void platform.share.copy(text).then((ok) => toast(t(ok ? 'works.share.copied' : 'works.share.failed')))}>{t('works.invite.copy')}</Button>
        </div>
      </div>
    </Card>
  );
}
