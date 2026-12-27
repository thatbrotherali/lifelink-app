import { beforeEach, describe, expect, it } from 'vitest';
import '@/app/registry';
import { base64url, checkWork, codeOf, isGenuine, myKey, openCode, openSigned, Refused, sign } from './signed';
import { accept, confirmHours, forget, helperKey, helpers, helperStage, isExpected, isOver, merge, mine, misfitOf, noteAnswerTold, noteProofTold, noteWorkTold, organiserStage, publish, putDown, readDone, setFinished, takeBack, works, type Helper, type KnownWork } from './store';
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

describe('links and data of the version before', () => {
  // Made and signed by the version of 27 December 2026 (commit 08ab75f), with a key that no longer exists.
  const OLD = {
    work: 'w1.BPRmYdPUtHCWhQ3EcC3CA89H7v1WJ1LIp6MPLDEt_6YBV9RwBqYKRnANnDVuwUxImmtOVfUXuHd57R6xykRv0pQ.0xD4RHcTmwSHk3tXGOTHX0JelpwULh6BVCpBk8Nudfesn_Ti2csMAGf2gGZCGS9_vncw_IX93DxD7fkn2lfJqA.NVBNT8MwDP0r0RPHtEq7iW058XFFDKEiJD4OWWfaqFlSJWkHQvx35MF8eJL9bL9nf8PuoVH_R3GCJcP6nJ4DEtlmR9C4dWS8mEaRexJtJBogYXZhytC4idZ3onNhplS--WcSvZlJ7EyXSkiE2EFj6yaxjZ3xNlGERBt8Ni2PBzdd0ac5jI5K7mVu8jl-QeP6CRKjMy2beLQzRfFgIovvDfO1qleFqgq1gcSxJw-NjchBVBUk-jDFBL2QGCmMfMhSIg3WuQT9ijv7ka1nwYbM4RjigHeJTPGQoDEau2fxk87FohbGC1548jdThEbDzwiTb63jak_twJP3wRO_J_8ZvCyquqhXjVprpbRSpVLqBT-_',
    claim: 'c1.BPRmYdPUtHCWhQ3EcC3CA89H7v1WJ1LIp6MPLDEt_6YBV9RwBqYKRnANnDVuwUxImmtOVfUXuHd57R6xykRv0pQ.83HcaYEeFhfkXBoU8F_L5GER594qbqbjz2oX-6-KiN8Uck3EqWvWBCCeROBDh2x3yjrggTj4GOBF8yb5b-G5Dw.NYpRb4IwGEX_SnOfYfmoDrBvgCawuYnNwOHL0iCbxFAcVnBZ_O8L2zzJPclNzjeGtjtAgP9j_2o6yr_dG7DQdh9K16eqg0CYyqbYpZmJo81-PVmU0SQK_Fns9c7mwVkmR_cpXc4X5s0twnwmh_CzeJQ6eNbz_Dxkl6RpzCp_z17P8e7ek-7l6yB7Oq5hQaumgkDQ1Fqx1amqYaFstVGlgQBNiRj9bYxbM8YJ26u-Yor1SsOCGktO3LUdbnPvhXxBJIjuiGiL6w8',
    done: 'd1.BPRmYdPUtHCWhQ3EcC3CA89H7v1WJ1LIp6MPLDEt_6YBV9RwBqYKRnANnDVuwUxImmtOVfUXuHd57R6xykRv0pQ.R5pP_33nDkA67p3c93Bkfh6IpFKWBZ8V1p2K31yrA5dhi4t-PdP892ApJLMEnVnZf4lCvS1mWRs4j8kazzzT6g.TVBda4NAAPsrkudrOe1q7b1ZW7BbN63Mdt0Y46hXe6inO89-MPbfh2OF5SGQkBDIF861LsDg_GHwS3c9eTd5AwiMNKUAQ1AKrqyuscxRWHstRAGCWudgiMrOinTOlWyFBkFT8n1fSeRJaCvmuo82Qre1AsMsTqpdFqcmDLbH9WixD0aB703Dycne3turZeM-xqv5wny4u9lmmpxnn7uHRPlPar7pzullWVUm2hzSly7MxpPEvVyL5ESbNQgUr_pZv5KKW1ErJAiOdadbMGc4JmgLWZYt2BtW8mCkyvFOkPFrfwZ13IHtDBwXBNz8dybP1GOUMkqHlNJXfP8A',
  };
  it('still open, and mean the same', async () => {
    const id = '22222222-2222-4222-8222-222222222222';
    expect((await openCode(OLD.work)).data).toEqual({
      id, title: 'Clean up the creek', about: 'Bring gloves.\nWe have bags.', org: 'Olu Organiser', contact: 'olu@example.org', country: 'AU', place: 'River Park', day: '2027-01-09', when: '9 to 11', hours: 3, people: 4,
      skills: ['Lifting', 'Teamwork'], terms: 'paid', pay: '$32 an hour', cover: 'The council', checks: 'None', at: '2026-12-27T08:00:00.000Z',
    });
    expect((await openCode(OLD.claim)).data).toMatchObject({ work: id, name: 'Amina Osei', contact: '0400 000 000', note: 'I have a van' });
    expect((await openCode(OLD.done)).data).toMatchObject({ work: id, name: 'Amina Osei', hours: 2.5, day: '2026-12-26' });
  });
  it('do not claim to know whether something was passed on', () => {
    const claim: Claim = { work: ID, organiser: 'x', name: 'Ben', at: '2027-01-02T08:00:00.000Z' };
    const signed: Signed = { kind: 'claim', body: JSON.stringify(claim), key: 'x', sig: 'x' };
    expect(helperStage({ state: 'taken', claim: signed, at: claim.at })).toBe('tell');
    expect(helperStage({ state: 'finished', claim: signed, at: claim.at })).toBe('ask');
    const k: KnownWork = { work: work(), key: 'x', signed, from: 'me' };
    expect(organiserStage(k, [{ claim, done: signed, doneHours: 2 }])).toBe('proof');
  });
});

describe('where a work stands', () => {
  it('goes step by step for the helper, and only by what they did', async () => {
    const organiser = await stranger();
    await accept(await openSigned(await organiser.sign('work', work())));
    const stage = async () => helperStage(await mine.get(ID));
    expect(await stage()).toBe('free');
    await putDown((await works.get(ID))!, { name: 'Amina' });
    expect(await stage()).toBe('tell');
    await noteAnswerTold(ID, 'copied');
    expect(await stage()).toBe('waiting');
    await setFinished(ID, true);
    expect(await stage()).toBe('ask');
    const asked = await openSigned((await mine.get(ID))!.claim);
    expect(asked.data).toMatchObject({ name: 'Amina', did: true });
    await noteAnswerTold(ID, 'sent');
    expect(await stage()).toBe('asked');
    await setFinished(ID, false);
    expect(await stage()).toBe('waiting');
    expect((await openSigned((await mine.get(ID))!.claim)).data).not.toHaveProperty('did');
    await takeBack((await works.get(ID))!, 'Amina');
    expect(await stage()).toBe('off');
    await noteAnswerTold(ID, 'shown');
    expect(await stage()).toBe('offTold');
  });
  it('goes step by step for the organiser', async () => {
    await publish(work({ day: '2027-01-10' }));
    const stage = async (day: string) => organiserStage((await works.get(ID))!, (await helpers.list()).map((h) => h.value), day);
    expect(await stage('2027-01-01')).toBe('open');
    await noteWorkTold(ID, 'copied');
    expect(await stage('2027-01-01')).toBe('sent');
    expect(await stage('2027-01-11')).toBe('over');
    const ben = await stranger();
    const claim: Claim = { work: ID, organiser: await myKey(), name: 'Ben', at: '2027-01-02T08:00:00.000Z' };
    await accept(await openSigned(await ben.sign('claim', claim)));
    expect(await stage('2027-01-03')).toBe('early');
    expect(await stage('2027-01-10')).toBe('confirm');
    await accept(await openSigned(await ben.sign('claim', { ...claim, at: '2027-01-03T08:00:00.000Z', did: true })));
    expect(await stage('2027-01-03')).toBe('confirm');
    await confirmHours((await works.get(ID))!, ben.key, 2, ' 12 trees stand ');
    expect(readDone((await helpers.get(helperKey(ID, ben.key)))!.done!).result).toBe('12 trees stand');
    expect(await stage('2027-01-11')).toBe('proof');
    await noteProofTold(ID, ben.key, 'sent');
    expect(await stage('2027-01-11')).toBe('finished');
    // A change keeps what is known about passing it on.
    await publish(work({ day: '2027-01-12', at: '2027-01-04T08:00:00.000Z' }));
    expect((await works.get(ID))!.told?.how).toBe('copied');
  });
  it('is full when enough people are down, and does not count those who cannot come', () => {
    const h = (over: Partial<Claim>): Helper => ({ claim: { work: ID, organiser: 'x', name: 'Ben', at: '2027-01-02T08:00:00.000Z', ...over } });
    const k: KnownWork = { work: work({ people: 1 }), key: 'x', signed: { kind: 'work', body: '', key: '', sig: '' }, from: 'me' };
    expect([organiserStage(k, [h({})]), organiserStage(k, [h({ off: true })])]).toEqual(['full', 'open']);
  });
  it('takes hours by itself only for a work the member put themselves down for', async () => {
    const organiser = await stranger();
    const done: Done = { work: ID, title: 'Plant trees', org: 'Street group', place: 'x', person: await myKey(), name: 'Amina', hours: 2, skills: [], day: '2027-01-02', at: '2027-01-03T08:00:00.000Z' };
    const o = await openSigned(await organiser.sign('done', done));
    expect(await isExpected(o)).toBe(false);
    await accept(await openSigned(await organiser.sign('work', work())));
    expect(await isExpected(o)).toBe(false);
    await putDown((await works.get(ID))!, { name: 'Amina' });
    expect(await isExpected(o)).toBe(true);
    expect(await isExpected(await openSigned(await (await stranger()).sign('done', done)))).toBe(false);
    // Hours that were corrected are not replaced by the older ones.
    await accept(await openSigned(await organiser.sign('done', { ...done, hours: 3, at: '2027-01-04T08:00:00.000Z' })));
    expect(await misfitOf(o)).toBe('older');
  });
});
