import { beforeEach, describe, expect, it } from 'vitest';
import '@/app/registry';
import { base64url, checkWork, codeOf, isGenuine, myKey, openCode, openSigned, Refused, sign } from './signed';
import { accept, confirmHours, forget, helperKey, helpers, isOver, merge, mine, misfitOf, publish, putDown, readDone, works, type KnownWork } from './store';
import type { Claim, Done, Signed, Work } from './types';

const ID = '11111111-1111-4111-8111-111111111111';
const work = (over: Partial<Work> = {}): Work => ({ id: ID, title: 'Plant trees', about: 'Bring boots', org: 'Street group', place: 'River Street', hours: 2, people: 3, skills: ['Gardening'], terms: 'voluntary', at: '2027-01-01T08:00:00.000Z', ...over });
/** Another person's device. */
async function stranger() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
  const key = base64url(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)));
  return {
    key,
    async sign(kind: Signed['kind'], data: object): Promise<Signed> {
      const body = JSON.stringify(data);
      const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, new TextEncoder().encode(`lifelink:${kind}:1:${body}`));
      return { kind, body, key, sig: base64url(new Uint8Array(sig)) };
    },
  };
}
const refusal = (p: Promise<unknown>) => p.then(() => 'accepted', (e: unknown) => (e instanceof Refused ? e.reason : e));
beforeEach(async () => { await Promise.all([works.clear(), mine.clear(), helpers.clear()]); });

describe('signed links', () => {
  it('come back the same, also from inside a message', async () => {
    const code = await codeOf(await sign('work', work()));
    const o = await openCode(`Can you help?\nhttps://app.test/#/works/open/${code}\nThanks`);
    expect(o).toMatchObject({ kind: 'work', key: await myKey(), data: work() });
  });
  it('refuse a changed word, another signature, and a different use', async () => {
    const s = await sign('work', work());
    expect(await isGenuine(s)).toBe(true);
    expect(await refusal(openSigned({ ...s, body: s.body.replace('Bring boots', 'Bring money') }))).toBe('changed');
    expect(await refusal(openSigned({ ...s, key: (await stranger()).key }))).toBe('changed');
    const done: Done = { work: ID, title: 'x', org: 'x', place: 'x', person: await myKey(), name: 'x', hours: 1, skills: [], day: '2027-01-01', at: '2027-01-01T08:00:00.000Z' };
    expect(await refusal(openSigned({ ...(await sign('done', done)), kind: 'claim' }))).toBe('damaged');
  });
  it('refuse what is not a proper work', async () => {
    const bad: Record<string, unknown>[] = [{ hours: -1 }, { hours: 1e9 }, { hours: 1.1 }, { people: 0 }, { title: '' }, { title: 'x'.repeat(101) }, { terms: 'slave' }, { terms: 'paid' }, { day: '2027-13-01' }, { skills: 'x' }, { id: '../x' }, { country: 'Australia' }];
    for (const b of bad) expect(() => checkWork({ ...work(), ...b }), JSON.stringify(b)).toThrow();
    expect(checkWork({ ...work(), extra: '<script>', title: 'Safe\u202e title' })).toEqual(work({ title: 'Safe title' }));
    expect(await refusal(openCode('hello'))).toBe('not-lifelink');
    expect(await refusal(openCode(`w1.${'a'.repeat(87)}.${'b'.repeat(86)}.zzzz`))).not.toBe('accepted');
  });
  it('do not unfold into something enormous', async () => {
    const big = new Response(new Uint8Array(5_000_000)).body!.pipeThrough(new CompressionStream('deflate-raw'));
    const packed = base64url(new Uint8Array(await new Response(big).arrayBuffer()));
    expect(await refusal(openCode(`w1.${'a'.repeat(87)}.${'b'.repeat(86)}.${packed}`))).toBe('too-big');
  });
});

describe('organising', () => {
  it('takes an answer meant for this device, and only this organiser can confirm', async () => {
    await publish(work());
    const helper = await stranger();
    const claim: Claim = { work: ID, organiser: await myKey(), name: 'Ben', at: '2027-01-02T08:00:00.000Z' };
    const o = await openSigned(await helper.sign('claim', claim));
    expect(await misfitOf(o)).toBeUndefined();
    await accept(o);
    await confirmHours((await works.get(ID))!, helper.key, 1.5);
    const h = (await helpers.get(helperKey(ID, helper.key)))!;
    expect(readDone(h.done!)).toMatchObject({ person: helper.key, name: 'Ben', hours: 1.5, title: 'Plant trees' });
    expect(await misfitOf(await openSigned(await helper.sign('claim', { ...claim, organiser: helper.key })))).toBe('not-for-you');
    expect(await misfitOf(await openSigned(await helper.sign('claim', { ...claim, at: '2026-01-01T00:00:00.000Z' })))).toBe('older');
    await forget(ID);
    expect(await helpers.count()).toBe(0);
    expect(await misfitOf(o)).toBe('unknown-work');
  });
});

describe('helping', () => {
  it('puts the member down, and accepts hours only from the organiser of that work', async () => {
    const organiser = await stranger();
    const o = await openSigned(await organiser.sign('work', work()));
    await accept(o);
    await putDown((await works.get(ID))!, { name: ' Amina ', contact: '' });
    const m = (await mine.get(ID))!;
    expect(JSON.parse(m.claim!.body)).toMatchObject({ organiser: organiser.key, name: 'Amina' });
    const done: Done = { work: ID, title: 'Plant trees', org: 'Street group', place: 'x', person: await myKey(), name: 'Amina', hours: 2, skills: [], day: '2027-01-02', at: '2027-01-03T08:00:00.000Z' };
    expect(await misfitOf(await openSigned(await (await stranger()).sign('done', done)))).toBe('wrong-signer');
    expect(await misfitOf(await openSigned(await organiser.sign('done', { ...done, person: organiser.key })))).toBe('other-person');
    // Nobody can confirm their own hours for someone else's work.
    expect(await misfitOf(await openSigned(await sign('done', done)))).toBe('wrong-signer');
    await accept(await openSigned(await organiser.sign('done', done)));
    expect((await mine.get(ID))!.state).toBe('confirmed');
  });
  it('does not let anyone replace a known work', async () => {
    const [a, b] = [await stranger(), await stranger()];
    await accept(await openSigned(await a.sign('work', work())));
    expect(await misfitOf(await openSigned(await b.sign('work', work({ at: '2028-01-01T00:00:00.000Z' }))))).toBe('other-organiser');
    const known = (await works.get(ID))!;
    const fake: KnownWork = { ...known, key: b.key, work: work({ title: 'Fake', at: '2028-01-01T00:00:00.000Z' }), from: 'board' };
    expect(merge([known], [fake])[0]!.work.title).toBe('Plant trees');
    const newer: KnownWork = { ...known, work: work({ title: 'Plant more trees', at: '2028-01-01T00:00:00.000Z' }), from: 'board' };
    expect(merge([known], [newer])[0]!.work.title).toBe('Plant more trees');
    expect([isOver(work({ day: '2027-01-01' }), '2027-01-02'), isOver(work({ day: '2027-01-02' }), '2027-01-02'), isOver(work())]).toEqual([true, false, false]);
  });
});
