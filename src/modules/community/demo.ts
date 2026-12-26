/** Examples, marked Demo everywhere they appear. Shown only when asked for, and removed in one step. */
import type { Translate } from '@/core';
import { items, removeItem, type Content } from './items';
import { clockAt, hereZone } from './time';

export async function addExamples(t: Translate, now = new Date()): Promise<void> {
  const saturday = new Date(now);
  saturday.setDate(now.getDate() + ((6 - now.getDay() + 7) % 7 || 7));
  saturday.setHours(10, 0, 0, 0);
  const end = new Date(saturday);
  end.setHours(12);
  const lines = (key: string) => t(key).split('\n');
  const examples: Record<string, Content> = {
    event: { kind: 'event', title: t('community.demo.event'), start: clockAt(saturday), end: clockAt(end), zone: hereZone(), place: t('community.demo.eventPlace'), details: t('community.demo.eventDetails') },
    offer: { kind: 'offer', direction: 'offer', title: t('community.demo.offer'), when: t('community.demo.offerWhen'), details: t('community.demo.offerDetails') },
    proposal: { kind: 'proposal', title: t('community.demo.proposal'), details: t('community.demo.proposalDetails'), pros: lines('community.demo.pros'), cons: lines('community.demo.cons'), questions: lines('community.demo.questions') },
    poll: { kind: 'poll', title: t('community.demo.poll'), options: lines('community.demo.options') },
  };
  for (const [name, content] of Object.entries(examples)) await items.put(`demo-${name}`, { content, addedAt: now.toISOString(), demo: true });
}
export async function removeExamples(): Promise<void> {
  for (const { key, value } of await items.list()) if (value.demo) await removeItem(key);
}
