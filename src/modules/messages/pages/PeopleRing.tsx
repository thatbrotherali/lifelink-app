import { UserPlus } from 'lucide-react';
import { Link } from 'react-router';
import { initials, useSettings, useT, type CirclePerson } from '@/core';
import { ListRow, Avatar, Ring, SeatFace } from '@/ui';
import { travelName } from '../circle';

const SEATS = ['learn', 'health', 'enjoy', 'learn', 'people', 'health'];

/** "Dr" or "Aunt" alone says too little. */
const TITLE = /^(?:dr|mr|mrs|ms|miss|aunt|aunty|auntie|uncle|the)\.?\s/i;
/** The six people the member was last in touch with, linked in a ring, and room for one more in the middle. */
export function PeopleRing({ people, addTo }: { people: CirclePerson[]; addTo: string }) {
  const t = useT();
  const add = <Link to={addTo}><UserPlus size={30} aria-hidden /><span>{t('messages.ring.add')}</span></Link>;
  // With very large text names do not fit around a ring. A list says the same.
  if (useSettings().textSize >= 130)
    return (
      <ul className="ll-list ll-card ll-card--flush">
        {people.slice(0, SEATS.length).map((p) => <ListRow key={p.id} start={<Avatar name={p.name} colour={p.colour} />} title={p.name} detail={p.unread ? t('messages.ring.unread', { count: p.unread }) : undefined} to={p.to} />)}
        <ListRow icon={UserPlus} tint="people" title={t('messages.ring.add')} to={addTo} />
      </ul>
    );
  return (
    <Ring label={t('messages.ring')} seats={SEATS.map((colour, i) => ({ id: people[i]?.id ?? `empty-${i}`, colour, node: people[i] && <Seat person={people[i]} /> }))}>
      {add}
    </Ring>
  );
}

function Seat({ person: p }: { person: CirclePerson }) {
  const t = useT();
  const unread = p.unread ?? 0;
  return (
    <Link to={p.to}>
      <SeatFace
        name={p.group || TITLE.test(p.name) ? p.name : p.name.split(/\s+/)[0]!} group={p.group} travel={travelName(p.id)} style={p.group ? undefined : { background: `var(--avatar-${p.colour})` }}
        badge={unread > 0 && <><span aria-hidden>{unread}</span><span className="ll-visually-hidden">{t('messages.ring.unread', { count: unread })}</span></>}
      >
        {initials(p.name)}
      </SeatFace>
    </Link>
  );
}
