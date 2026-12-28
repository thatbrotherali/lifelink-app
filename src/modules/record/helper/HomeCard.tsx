import { useStore, useT } from '@/core';
import { ButtonLink, Card } from '@/ui';
import { helpers } from './store';

/** On Home while someone helps, so that it is not forgotten. */
export default function HomeCard() {
  const t = useT();
  const now = useStore(helpers).entries.find((e) => !e.value.end);
  return now ? <Card title={t('record.helper.now', { name: now.value.name })}><ButtonLink to="/record/helper">{t('record.helper.open')}</ButtonLink></Card> : null;
}
