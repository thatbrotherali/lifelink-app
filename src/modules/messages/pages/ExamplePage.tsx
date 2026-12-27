import { useParams } from 'react-router';
import { useT } from '@/core';
import { Banner, ButtonLink, DemoTag, PageHeader } from '@/ui';
import { travelName } from '../circle';
import { EXAMPLES, EXAMPLES_PATH } from '../examples';
import { PersonView } from './PersonView';
import '../messages.css';

export default function ExamplePage() {
  const t = useT();
  const { id = '' } = useParams();
  const person = EXAMPLES[id];
  if (!person) return <PageHeader title={t('messages.example.gone')} back={{ to: EXAMPLES_PATH, label: t('messages.name') }} />;
  const name = t(`messages.example.${id}`);
  const call = `/messages/example/${id}/call`;
  return (
    <PersonView
      travel={travelName(id)} back={EXAMPLES_PATH} name={name} colour={person.colour} group={person.group} tag={<DemoTag />} messageTo="/messages/connect" voice={call} video={call}
      last={[{ id: '1', own: false, text: t(`messages.example.${id}.1`) }, { id: '2', own: true, text: t(`messages.example.${id}.2`) }]}
    >
      <Banner><p>{t('messages.example.note', { name })}</p><ButtonLink to="/messages/connect">{t('messages.none.connect')}</ButtonLink></Banner>
    </PersonView>
  );
}
