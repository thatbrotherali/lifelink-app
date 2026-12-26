import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useT } from '@/core';
import { Avatar, Banner, Button, Card, IconButton, ListRow, PageHeader, SegmentedControl, TextArea, TextField } from '@/ui';
import { Gate, useErrorText } from '../common';
import { colourOf } from '../lib/colour';
import type { Messaging } from '../live/messaging';
import { PersonField, type Found } from './PersonField';

export default function NewPage() {
  const t = useT();
  const [kind, setKind] = useState<'who' | 'group'>('who');
  return (
    <>
      <PageHeader title={t('messages.new')} back={{ to: '/messages', label: t('messages.name') }} />
      <Gate>
        {(messaging) => (
          <div className="ll-stack ll-measure">
            <SegmentedControl
              label={t('messages.new.kind')} value={kind} onChange={setKind}
              options={[{ value: 'who', label: t('messages.new.who') }, { value: 'group', label: t('messages.new.group') }]}
            />
            {kind === 'who' ? <OnePerson messaging={messaging} /> : <Group messaging={messaging} />}
          </div>
        )}
      </Gate>
    </>
  );
}

function useOpen() {
  const navigate = useNavigate();
  return (id: string) => navigate(`/messages/chat/${encodeURIComponent(id)}`, { replace: true });
}

function OnePerson({ messaging }: { messaging: Messaging }) {
  const t = useT();
  const open = useOpen();
  const errorText = useErrorText();
  const [person, setPerson] = useState<Found>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const start = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await open(await messaging.startWith(person!.id));
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };
  if (!person) return <Card><PersonField primary messaging={messaging} action={t('messages.new.find')} onFound={setPerson} /></Card>;
  return (
    <Card>
      <div className="ll-stack" role="status">
        <div className="messages-request">
          <Avatar name={person.name} colour={colourOf(person.id)} />
          <div><strong>{t('messages.new.found', { name: person.name })}</strong><p className="ll-muted ll-small">{person.id}</p></div>
        </div>
        {person.cardName && <Banner>{t('messages.new.cardName', { name: person.cardName })}</Banner>}
        <p>{t('messages.new.inviteBody')}</p>
        {error && <Banner tone="danger" live>{error}</Banner>}
        <div className="ll-row">
          <Button variant="primary" disabled={busy} onClick={() => void start()}>{t('messages.new.invite', { name: person.name })}</Button>
          <Button variant="quiet" onClick={() => setPerson(undefined)}>{t('common.back')}</Button>
        </div>
      </div>
    </Card>
  );
}

function Group({ messaging }: { messaging: Messaging }) {
  const t = useT();
  const open = useOpen();
  const errorText = useErrorText();
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [people, setPeople] = useState<Found[]>([]);
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) return setNameError(t('messages.new.groupNameBad'));
    setBusy(true);
    setError(undefined);
    setNameError(undefined);
    try {
      await open(await messaging.createGroup(name.trim(), purpose.trim(), people.map((p) => p.id)));
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };
  return (
    <>
      <Card>
        <form id="new-group" className="ll-stack" onSubmit={(e) => void create(e)} noValidate>
          <TextField label={t('messages.new.groupName')} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} error={nameError} />
          <TextArea label={t('messages.new.purpose')} hint={t('messages.new.groupHint')} optional value={purpose} maxLength={400} rows={2} onChange={(e) => setPurpose(e.target.value)} />
        </form>
      </Card>
      <Card title={t('messages.new.people')}>
        <div className="ll-stack">
          {people.length > 0 && (
            <ul className="ll-list">
              {people.map((p) => (
                <ListRow
                  key={p.id} start={<Avatar name={p.name} colour={colourOf(p.id)} />} title={p.name} detail={p.id}
                  end={<IconButton icon={X} label={t('messages.new.removePerson', { name: p.name })} onClick={() => setPeople(people.filter((x) => x !== p))} />}
                />
              ))}
            </ul>
          )}
          <PersonField messaging={messaging} action={t('messages.new.addAction')} onFound={(p) => setPeople((all) => (all.some((x) => x.id === p.id) ? all : [...all, p]))} />
        </div>
      </Card>
      {error && <Banner tone="danger" live>{error}</Banner>}
      <div><Button type="submit" form="new-group" variant="primary" disabled={busy}>{t('messages.new.createGroup')}</Button></div>
    </>
  );
}
