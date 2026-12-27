import { Phone } from 'lucide-react';
import { useEmergencyGuessed, useEmergencyNumber, useT } from '@/core';
import { ButtonLink } from '@/ui';

/** A short question, and the two ways out of danger. Shown before anything else. */
export function Danger({ question }: { question: string }) {
  const t = useT();
  const number = useEmergencyNumber();
  const guessed = useEmergencyGuessed();
  return (
    <section className="services-danger" aria-label={t('services.emergency')}>
      <p><strong>{question}</strong></p>
      <div className="ll-row">
        {number && <a className="ll-button ll-button--danger" href={`tel:${number.replaceAll('#', '%23')}`}><Phone size={20} aria-hidden />{t('services.danger.call', { number })}</a>}
        <ButtonLink to="/safety">{t('services.sos')}</ButtonLink>
      </div>
      {(!number || guessed) && <p className="ll-small">{t(number ? 'services.danger.guessed' : 'services.danger.unknown')}</p>}
    </section>
  );
}
