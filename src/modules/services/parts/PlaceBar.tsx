import { MapPin } from 'lucide-react';
import { getLanguage, useT } from '@/core';
import { ButtonLink } from '@/ui';
import { placeName, type Where } from '../places';

export function PlaceBar({ where, guessed }: { where?: Where; guessed: boolean }) {
  const t = useT();
  return (
    <div className="services-place">
      <MapPin size={24} aria-hidden />
      <p><strong>{where ? placeName(where, getLanguage().code) : t('services.place.none')}</strong>{where && guessed && <span>{t('services.place.guess')}</span>}</p>
      <ButtonLink to="/services/place">{t(where ? 'services.place.change' : 'services.place')}</ButtonLink>
    </div>
  );
}
