import { FolderHeart, HandHeart, Pencil, Settings, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { formatDate, session, useProfile, useT } from '@/core';
import {
  Avatar, Button, ButtonLink, Card, ColourPicker, DemoTag, Dialog, ListRow, TextField, useDocumentTitle, useToast,
} from '@/ui';
import { LifeLinkCard } from './LifeLinkCard';
import './me.css';

export default function MePage() {
  const t = useT();
  const profile = useProfile()!;
  const [editing, setEditing] = useState(false);
  useDocumentTitle(t('me.name'));
  return (
    <>
      <header className="me-id">
        <Avatar name={profile.name} colour={profile.colour} size={72} />
        <div className="me-id__text">
          <h1 tabIndex={-1}>{profile.name}</h1>
          <p className="ll-muted">{t('me.since', { date: formatDate(profile.createdAt) })}</p>
        </div>
        <Button icon={Pencil} onClick={() => setEditing(true)}>{t('me.edit')}</Button>
      </header>
      <div className="me-layout">
        <section className="ll-stack" aria-labelledby="me-card-title">
          <h2 id="me-card-title">{t('me.card.title')}</h2>
          <LifeLinkCard />
          <div><ButtonLink to="/me/card" variant="primary">{t('me.card.open')}</ButtonLink></div>
        </section>
        <Card flush className="me-links">
          <ul className="ll-list">
            <ListRow icon={FolderHeart} title={t('me.record')} detail={t('me.record.row')} to="/record" />
            <ListRow icon={Settings} title={t('me.settings')} detail={t('me.settings.row')} to="/me/settings" />
            <ListRow icon={HandHeart} title={t('me.credits.title')} detail={t('me.credits.row')} end={<DemoTag />} to="/market/credits" />
            <ListRow icon={ShieldCheck} title={t('me.privacy')} detail={t('me.privacy.row')} to="/me/privacy" />
          </ul>
        </Card>
      </div>
      {editing && <EditProfile onClose={() => setEditing(false)} />}
    </>
  );
}

function EditProfile({ onClose }: { onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const profile = useProfile()!;
  const [name, setName] = useState(profile.name);
  const [colour, setColour] = useState(profile.colour);
  const [error, setError] = useState<string>();
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('me.nameError');
    try {
      await session.update({ name, colour });
      toast(t('common.saved'));
      onClose();
    } catch {
      setError('me.saveError');
    }
  };
  return (
    <Dialog
      title={t('me.edit')}
      onClose={onClose}
      actions={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="edit-profile" variant="primary">{t('common.save')}</Button>
        </>
      }
    >
      <form id="edit-profile" className="ll-stack" onSubmit={(e) => void save(e)} noValidate>
        <TextField label={t('me.nameField')} value={name} maxLength={40} autoComplete="nickname" onChange={(e) => setName(e.target.value)} error={error && t(error)} />
        <ColourPicker value={colour} onChange={setColour} />
      </form>
    </Dialog>
  );
}
