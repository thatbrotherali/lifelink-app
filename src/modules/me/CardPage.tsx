import { Copy, Share2 } from 'lucide-react';
import { session, useAccount, useProfile, useT } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, ButtonLink, PageHeader, useToast } from '@/ui';
import { LifeLinkCard } from './LifeLinkCard';

export default function CardPage() {
  const t = useT();
  const toast = useToast();
  const profile = useProfile()!;
  const account = useAccount();
  const signedIn = account.status === 'signed-in';
  const reachable = signedIn && !account.hidden;
  const copy = async () =>
    toast(t((await platform.share.copy(profile.contactCode)) ? 'me.card.copied' : 'me.card.copyFailed'));
  const share = async () => {
    const text = t('me.card.shareText', { code: profile.contactCode, name: profile.name });
    const outcome = await platform.share.share({ title: t('me.card.title'), text });
    if (outcome === 'copied') toast(t('me.card.copied'));
    if (outcome === 'failed') toast(t('me.card.copyFailed'));
  };
  return (
    <>
      <PageHeader title={t('me.card.title')} intro={reachable ? t('me.card.intro') : undefined} back={{ to: '/me', label: t('me.name') }} />
      <div className="me-layout">
        <LifeLinkCard large />
        <div className="ll-stack">
          {!reachable && (
            <Banner>
              <p>{t(signedIn ? 'me.card.hidden' : 'me.card.notYet')}</p>
              {signedIn && <ButtonLink to={session.getAccountProvider()!.managePath}>{t('me.card.hiddenChange')}</ButtonLink>}
            </Banner>
          )}
          <p>{t(reachable ? 'me.card.containsAddress' : 'me.card.contains')}</p>
          <div className="ll-row">
            <Button variant="primary" icon={Share2} onClick={() => void share()}>{t('me.card.share')}</Button>
            <Button icon={Copy} onClick={() => void copy()}>{t('me.card.copy')}</Button>
          </div>
        </div>
      </div>
    </>
  );
}
