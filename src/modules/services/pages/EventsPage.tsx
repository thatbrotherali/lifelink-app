import { useEffect, useState } from 'react';
import { useStore, useT, useVaultStatus } from '@/core';
import { Button, Card, Choice, ListRow, PageHeader, UnlockForm } from '@/ui';
import { EVENTS, eventOf } from '../events';
import { lists } from '../lists';
import { EVENT_ICONS } from '../parts/topics';
import '../services.css';

export default function EventsPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('services.events')} intro={t('services.events.intro')} back={{ to: '/services', label: t('services.title') }} />
      <div className="ll-stack">
        <ul className="ll-choices services-six" data-large>
          {EVENTS.map((e) => <Choice key={e.id} icon={EVENT_ICONS[e.id]} tint="help-soft" title={t(`services.event.${e.id}`)} to={`/services/events/${e.id}`} />)}
        </ul>
        <Mine />
        <Card flush><ul className="ll-list"><ListRow title={t('services.events.other')} detail={t('services.events.other.detail')} to="/find" /></ul></Card>
      </div>
    </>
  );
}

/** That there is a list may be seen. What it is about, only with the passcode. */
function Mine() {
  const t = useT();
  const open = useVaultStatus() === 'unlocked';
  const { entries } = useStore(lists);
  const [any, setAny] = useState(false);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    let live = true;
    const look = () => void lists.count().then((n) => live && setAny(n > 0), () => undefined);
    look();
    const stop = lists.subscribe(look);
    return () => { live = false; stop(); };
  }, []);
  if (!any) return null;
  const mine = entries.flatMap(({ key }) => eventOf(key) ?? []);
  return (
    <Card title={t('services.list')} flush={open} className={open ? undefined : 'll-measure'}>
      {open ? <ul className="ll-list">{mine.map((e) => <ListRow key={e.id} icon={EVENT_ICONS[e.id]} tint="help-soft" title={t(`services.event.${e.id}`)} to={`/services/events/${e.id}`} />)}</ul>
        : asking ? <UnlockForm /> : <Button onClick={() => setAsking(true)}>{t('services.list.unlock')}</Button>}
    </Card>
  );
}
