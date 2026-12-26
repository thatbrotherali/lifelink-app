import { beforeEach, expect, it, vi } from 'vitest';
import { openVaultInTests, useModuleInTests } from '@/test';
import messages from '../index';
import { MessagingError } from '../lib/errors';
import { Outbox, type Send } from './outbox';

useModuleInTests(messages);
beforeEach(() => openVaultInTests());
let online = true;
beforeEach(() => { online = true; });
const box = (send: Send) => new Outbox(send, () => online);
const settle = () => vi.waitFor(() => undefined);
const texts = (o: Outbox) => o.items.get().map((i) => `${i.text}:${i.failed ?? (i.eventId ? 'sent' : 'waiting')}`);

it('sends in order, one at a time', async () => {
  const sent: string[] = [];
  let busy = 0;
  const o = box(async (i) => {
    expect(++busy).toBe(1);
    await new Promise((r) => setTimeout(r, 5));
    busy--;
    sent.push(i.text!);
    return `$${i.text}`;
  });
  await Promise.all([o.add({ roomId: 'r', text: 'a' }), o.add({ roomId: 'r', text: 'b' })]);
  await o.add({ roomId: 'r', text: 'c' });
  await vi.waitFor(() => expect(sent).toHaveLength(3));
  expect(sent.at(-1)).toBe('c');
});

it('keeps waiting messages through a restart, and sends them with the same id', async () => {
  online = false;
  const first = box(async () => '$never');
  await first.add({ roomId: 'r', text: 'tunnel' });
  expect(texts(first)).toEqual(['tunnel:waiting']);
  const { id } = first.items.get()[0]!;

  const seen: string[] = [];
  const second = box(async (i) => { seen.push(i.id); return '$1'; });
  await second.load();
  online = true;
  await second.flush();
  expect(seen).toEqual([id]);
  expect(texts(second)).toEqual(['tunnel:sent']);
  const third = box(async () => { throw new Error('must not send again'); });
  await third.load();
  await third.flush();
  expect(texts(third)).toEqual([]);
});

it('a lost connection keeps the message; a refusal marks it and goes on with the next', async () => {
  const send = vi.fn<Send>()
    .mockRejectedValueOnce(Object.assign(new Error('gone'), { name: 'ConnectionError' }))
    .mockRejectedValueOnce(new MessagingError('not-allowed'))
    .mockResolvedValue('$ok');
  const o = box(send);
  await o.add({ roomId: 'r', text: 'a' });
  await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
  await settle();
  expect(texts(o)).toEqual(['a:waiting']);
  await o.add({ roomId: 'r', text: 'b' });
  await vi.waitFor(() => expect(texts(o)).toEqual(['a:not-allowed', 'b:sent']));
  await o.retry(o.items.get()[0]!.id);
  await vi.waitFor(() => expect(texts(o)).toEqual(['a:sent', 'b:sent']));
  o.stop();
});

it('does not upload a file again after a failed send', async () => {
  let uploads = 0;
  let tries = 0;
  const o = box(async (i, uploaded) => {
    if (!i.file!.uploaded) {
      uploads++;
      await uploaded({ ...i.file!, uploaded: { url: 'mxc://x/1' } as never });
    }
    if (++tries === 1) throw new MessagingError('other');
    return '$1';
  });
  await o.add({ roomId: 'r', file: { blob: new Blob(['x']), name: 'x.txt', type: 'text/plain' } });
  await vi.waitFor(() => expect(o.items.get()[0]!.failed).toBe('other'));
  await o.retry(o.items.get()[0]!.id);
  await vi.waitFor(() => expect(o.items.get()[0]!.eventId).toBe('$1'));
  expect(uploads).toBe(1);
});
