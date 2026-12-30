import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { onSoundInterruption, soundInterruption, useT } from '@/core';
import { IconButton } from '@/ui';
import { close, partOf } from '../player';
import { pathOf } from '../types';
import { Cover, PlayToggle, useNow } from './bits';
import '../media.css';

/** The small player. Absent during a call or an SOS, and on the page that shows the full one. */
export default function Dock() {
  const t = useT();
  const n = useNow();
  const { pathname } = useLocation();
  const [waiting, setWaiting] = useState(soundInterruption);
  useEffect(() => onSoundInterruption(() => setWaiting(soundInterruption())), []);
  if (!n || waiting || decodeURIComponent(pathname) === decodeURIComponent(pathOf(n.opened.item))) return null;
  return (
    <section className="media-dock" aria-label={t('media.player')}>
      <Link to={pathOf(n.opened.item)}>
        <Cover item={n.opened.item} />
        <span><strong>{partOf(n).title}</strong><span role={n.problem ? 'status' : undefined}>{n.problem ? t(`media.problem.${n.problem}`) : n.status === 'finished' ? t('media.finished') : n.opened.item.title}</span></span>
      </Link>
      <PlayToggle small />
      <IconButton icon={X} label={t('media.close')} onClick={close} />
    </section>
  );
}
