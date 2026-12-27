import { MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { getLanguage, useT } from '@/core';
import { placeName, type Where } from '../places';

/** One line: which place this is for, and the way to change it. */
export function PlaceBar({ where, guessed }: { where?: Where; guessed: boolean }) {
  const t = useT();
  return (
    <div className="services-place">
      <MapPin size={22} aria-hidden />
      <p><strong>{where ? placeName(where, getLanguage().code) : t('services.place.none')}</strong>{where && guessed && <span> {t('services.place.guess')}</span>}</p>
      <Link to="/services/place">{t(where ? 'services.place.change' : 'services.place')}</Link>
    </div>
  );
}
