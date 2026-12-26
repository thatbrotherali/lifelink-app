import { Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useT } from '@/core';
import { IconButton } from '@/ui';
import { useValue } from './observable';
import { forget, goTo, pending, turns } from './talk';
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
  if (!last || pathname.startsWith('/ask') || pathname.startsWith('/safety')) return null;
  return (
    <section className="ask-dock" aria-label={t('ask.name')}>
      <Link to="/ask">
        <Sparkles size={22} aria-hidden />
        <span><strong>{t('ask.back')}</strong><span role="status">{waiting ? t('ask.waiting') : last.status === 'working' ? t('ask.working') : last.answer ?? last.question}</span></span>
      </Link>
      <IconButton icon={X} label={t('ask.forget')} onClick={forget} />
    </section>
  );
}
