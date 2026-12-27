import { Mail, MessageCircle, Pencil, Phone, Trash2 } from 'lucide-react';
import { ViewTransition } from 'react';
import { useNavigate, useParams } from 'react-router';
import { initials, useStore, useT } from '@/core';
import { Button, ButtonLink, PageHeader, useToast } from '@/ui';
import { travelName } from '../circle';
import { contacts, telephone } from '../contacts';
import { colourOf } from '../lib/colour';
import '../messages.css';

/** Someone the member wrote down. Calling, texting and email open the phone's own apps. */
export default function ContactPage() {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const { id = '' } = useParams();
  const { status, entries } = useStore(contacts);
  const c = entries.find((e) => e.key === id)?.value;
  const back = { to: '/messages', label: t('messages.name') };
  if (!c) return status === 'loading' ? null : <PageHeader title={t('messages.person.missing')} back={back} />;
  const failed = () => toast(t('messages.contact.failed'));
  const remove = () => contacts.delete(id).then(async () => {
    await navigate('/messages', { replace: true });
    toast(t('messages.contact.removed', { name: c.name }), { action: { label: t('messages.contact.putBack'), run: () => void contacts.put(id, c).catch(failed) } });
  }, failed);
  return (
    <div className="messages-person">
      <div className="messages-person__top">
        <PageHeader title={c.name} back={back} />
        <ViewTransition name={travelName(id)} share="travel" default="none">
          <span className="messages-person__face" aria-hidden data-initials={initials(c.name)} style={{ background: `var(--avatar-${colourOf(id)})` }} />
        </ViewTransition>
        <div className="messages-person__ways">
          {c.phone && <a href={`tel:${telephone(c.phone)}`} data-kind="voice"><Phone size={32} aria-hidden /><span>{t('messages.contact.call')}</span></a>}
          {c.phone && <a href={`sms:${telephone(c.phone)}`} data-kind="message"><MessageCircle size={32} aria-hidden /><span>{t('messages.contact.text')}</span></a>}
          {c.email && <a href={`mailto:${c.email}`} data-kind="video"><Mail size={32} aria-hidden /><span>{t('messages.contact.write')}</span></a>}
        </div>
      </div>
      <div className="ll-stack messages-person__rest">
        <p className="ll-address">{[c.phone, c.email].filter(Boolean).join(', ')}</p>
        <p className="ll-muted">{t('messages.contact.apps')}</p>
        <div className="ll-row">
          <ButtonLink icon={Pencil} to={`/messages/contact/${id}/edit`}>{t('messages.contact.change')}</ButtonLink>
          <Button variant="quiet" icon={Trash2} onClick={() => void remove()}>{t('messages.contact.remove')}</Button>
        </div>
      </div>
    </div>
  );
}
