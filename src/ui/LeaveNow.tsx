import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useT } from '@/core/react';
import { conversation } from '@/core/tools';
import { Button } from './components';

/** The way out, always in reach where someone may be watched: at once to the news, with this page gone from Back and the question forgotten. */
export function LeaveNow() {
  const t = useT();
  const navigate = useNavigate();
  const leave = () => {
    conversation.forget();
    void navigate('/news', { replace: true });
  };
  return (
    <div className="ll-leave">
      <Button variant="primary" icon={LogOut} onClick={leave}>{t('common.leaveNow')}</Button>
      <p>{t('common.leaveNow.note')}</p>
    </div>
  );
}
