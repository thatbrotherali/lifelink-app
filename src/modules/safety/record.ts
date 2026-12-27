import { emergencyNumber, t, type RecordFact } from '@/core';
import { history } from './alert';
import { isReady, readDetails } from './details';

export async function record(): Promise<RecordFact[]> {
  const [details, past] = [await readDetails(), await history.list()];
  const facts: RecordFact[] = [];
  if (details && isReady(details)) facts.push({ area: 'safety', kind: 'now', title: t('safety.record.ready', { count: details.contacts.length }), to: '/safety/setup' });
  else facts.push({ area: 'safety', kind: 'next', title: t('safety.record.setup'), to: '/safety/setup' });
  const number = emergencyNumber.isGuessed() ? undefined : emergencyNumber.get();
  if (number) facts.push({ area: 'safety', kind: 'now', title: t('safety.record.number', { number }), to: '/safety' });
  // Only practice is told. A real alert stays in SOS.
  const practice = past.map((p) => p.value).filter((a) => a.test).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  if (practice) facts.push({ area: 'safety', kind: 'done', title: t('safety.record.practised'), at: practice.startedAt, to: '/safety/practice' });
  else if (details && isReady(details)) facts.push({ area: 'safety', kind: 'next', title: t('safety.record.practise'), to: '/safety/practice' });
  return facts;
}
