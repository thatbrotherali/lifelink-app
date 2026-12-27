import { BookUser } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useStore, useT } from '@/core';
import { Button, PageHeader, TextField, useToast } from '@/ui';
import { clean, contactPath, contacts, picker, type Contact } from '../contacts';

export default function ContactFormPage() {
  const { id } = useParams();
  const { status, entries } = useStore(contacts);
  if (status === 'loading') return null;
  return <Form key={id} id={id} old={entries.find((e) => e.key === id)?.value} />;
}

function Form({ id, old }: { id?: string; old?: Contact }) {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const [v, setV] = useState({ name: old?.name ?? '', phone: old?.phone ?? '', email: old?.email ?? '' });
  const [problem, setProblem] = useState<string>();
  const pick = picker();
  const choose = () => void pick!.select(['name', 'tel', 'email'], { multiple: false }).then(([c]) => { if (c) setV({ name: c.name?.[0] ?? '', phone: c.tel?.[0] ?? '', email: c.email?.[0] ?? '' }); }, () => undefined);
  const save = (e: FormEvent) => {
    e.preventDefault();
    const c = clean(v);
    if ('problem' in c) return setProblem(c.problem);
    const key = id ?? crypto.randomUUID();
    contacts.put(key, c.contact).then(() => navigate(contactPath(key), { replace: true }), () => toast(t('messages.contact.failed')));
  };
  const error = (...of: string[]) => (problem && of.includes(problem) ? t(`messages.contact.error.${problem}`) : undefined);
  return (
    <>
      <PageHeader title={t(id ? 'messages.contact.edit' : 'messages.ring.add')} intro={t('messages.contact.intro')} back={id ? { to: contactPath(id), label: v.name } : { to: '/messages', label: t('messages.name') }} />
      <form className="ll-stack ll-measure" noValidate onSubmit={save}>
        {pick && !id && <div><Button icon={BookUser} onClick={choose}>{t('messages.contact.pick')}</Button></div>}
        <TextField label={t('messages.contact.name')} value={v.name} maxLength={60} autoComplete="off" error={error('name')} onChange={(e) => setV({ ...v, name: e.target.value })} />
        <TextField label={t('messages.contact.phone')} type="tel" value={v.phone} maxLength={40} autoComplete="off" error={error('phone', 'reach')} onChange={(e) => setV({ ...v, phone: e.target.value })} />
        <TextField label={t('messages.contact.email')} optional type="email" value={v.email} maxLength={120} autoComplete="off" error={error('email')} onChange={(e) => setV({ ...v, email: e.target.value })} />
        <div><Button type="submit" variant="primary">{t('common.save')}</Button></div>
        <p className="ll-muted ll-small">{t('messages.contact.where')}</p>
      </form>
    </>
  );
}
