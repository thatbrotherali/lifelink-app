import { MatrixEvent } from 'matrix-js-sdk';
import { describe, expect, it } from 'vitest';
import { callOutcome, readFile } from './model';

const me = '@me:x';
const event = (type: string, sender: string, at: number, content: object = {}) =>
  new MatrixEvent({ type, sender, origin_server_ts: at, event_id: `$${type}${at}`, room_id: '!r', content });
const start = 1_000_000;
const invite = (sender: string, sdp = 'm=audio 9') => event('m.call.invite', sender, start, { call_id: 'c', lifetime: 60_000, offer: { sdp } });
const outcome = (sender: string, rest: MatrixEvent[], now = start + 1000) => {
  const first = invite(sender);
  return callOutcome(first, [first, ...rest], me, now);
};

describe('what became of a call', () => {
  it('answered and hung up', () =>
    expect(outcome('@b:x', [event('m.call.answer', me, start + 5000), event('m.call.hangup', '@b:x', start + 65_400)])).toMatchObject({ outcome: 'ended', seconds: 60, video: false }));
  it('missed, or not answered, depending on who called', () => {
    const hangup = event('m.call.hangup', '@b:x', start + 9000);
    expect(outcome('@b:x', [hangup]).outcome).toBe('missed');
    expect(outcome(me, [hangup]).outcome).toBe('unanswered');
  });
  it('missed when nobody ever said goodbye', () => {
    expect(outcome('@b:x', [], start + 30_000).outcome).toBe('ongoing');
    expect(outcome('@b:x', [], start + 61_000).outcome).toBe('missed');
  });
  it('declined', () => expect(outcome('@b:x', [event('m.call.reject', me, start + 3000)]).outcome).toBe('declined'));
  it('video', () => {
    const first = invite('@b:x', 'm=audio 9\r\nm=video 9');
    expect(callOutcome(first, [first], me, start).video).toBe(true);
  });
});

describe('file details from other people', () => {
  it('takes only a server address, and makes the name harmless', () => {
    expect(readFile({ body: 'x', url: 'https' + '://evil.example/x' })).toBeUndefined();
    expect(readFile({ body: 'x', url: 'javascript:alert(1)' })).toBeUndefined();
    const file = readFile({ body: '..\\..\\x/report\u202Efdp.exe', url: 'mxc://x/1', info: { size: 'big', w: -1, mimetype: 5 } })!;
    expect(file.name).toBe('.._.._x_report_fdp.exe');
    expect(file).toMatchObject({ type: 'application/octet-stream', size: undefined, width: undefined });
  });
});
