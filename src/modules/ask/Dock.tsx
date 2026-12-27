import { Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useT } from '@/core';
import { IconButton } from '@/ui';
import { useValue } from './observable';
import { forget, goTo, isPrivate, pending, turns } from './talk';
import './ask.css';

/** The way back to the conversation after the assistant has opened a page. */
export default function Dock() {
  const t = useT();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const last = useValue(turns).at(-1);
  const waiting = useValue(pending);
  useEffect(() => {
    goTo.current = (path) => void navigate(path);
    return () => { goTo.current = undefined; };
  }, [navigate]);
  // Never on other pages when it is about danger: someone else may see the screen.
  if (!last || isPrivate(turns.get()) || pathname.startsWith('/find') || pathname.startsWith('/safety') || pathname === '/services/events/support') return null;
  return (
    <section className="ask-dock" aria-label={t('ask.name')}>
      <Link to="/find">
        <Sparkles size={22} aria-hidden />
        <span><strong>{t('ask.back')}</strong><span role="status">{waiting ? t('ask.waiting') : last.status === 'working' ? t('ask.working') : last.answer ?? t('ask.back.found')}</span></span>
      </Link>
      <IconButton icon={X} label={t('ask.forget')} onClick={forget} />
    </section>
  );
}
