import type { Translate } from '@/core';
import type { CallItem, Conversation, Item, MessageItem, NoticeItem } from '../live/model';

export const minutes = (seconds = 0) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function callText(t: Translate, c: CallItem): string {
  return t(`messages.callItem.${c.video ? 'video' : 'voice'}.${c.outcome}`, { time: minutes(c.seconds) });
}
export function noticeText(t: Translate, n: NoticeItem): string {
  return t(`messages.notice.${n.what}`, { name: n.from.name, who: n.who?.name ?? '', detail: n.detail ?? '' });
}
export function messageText(t: Translate, m: MessageItem): string {
  if (m.deleted) return t('messages.item.deleted');
  if (m.unreadable) return t(`messages.unreadable.${m.unreadable}`);
  return m.text ?? m.file?.name ?? '';
}
export function itemText(t: Translate, i: Item): string {
  return i.is === 'call' ? callText(t, i) : i.is === 'notice' ? noticeText(t, i) : messageText(t, i);
}
/** One line for the list. */
export function preview(t: Translate, c: Conversation): string {
  if (!c.last) return '';
  const text = itemText(t, c.last);
  if (c.last.is !== 'message') return text;
  return c.last.own ? t('messages.you', { text }) : c.group ? `${c.last.from.name}: ${text}` : text;
}
