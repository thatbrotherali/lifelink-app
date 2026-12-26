import { buildContactCode, useAccount, useProfile, useT } from '@/core';
import { RingsMark } from '@/ui';
import { QrCode } from '@/ui/qr/QrCode';
import './me.css';

export function useContactCode(): string {
  const profile = useProfile()!;
  const account = useAccount();
  return buildContactCode({
    name: profile.name,
    code: profile.contactCode,
    address: account.status === 'signed-in' && !account.hidden ? account.address : undefined,
  });
}

export function LifeLinkCard({ large }: { large?: boolean }) {
  const t = useT();
  const profile = useProfile()!;
  const text = useContactCode();
  return (
    <div className={large ? 'me-card me-card--large' : 'me-card'}>
      <div className="me-card__text">
        <RingsMark size={56} left="var(--plate-steel)" right="var(--plate-ice)" />
        <p className="me-card__name">{profile.name}</p>
        <p className="me-card__code"><span>{t('me.card.code')}</span><strong>{profile.contactCode}</strong></p>
        <p className="me-card__declared"><strong>{t('me.card.selfDeclared')}.</strong> {t('me.card.selfDeclaredDetail')}</p>
      </div>
      <QrCode className="me-qr" text={text} label={t('me.card.qr', { name: profile.name, code: profile.contactCode })} />
    </div>
  );
}
