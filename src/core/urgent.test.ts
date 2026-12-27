import { expect, it } from 'vitest';
import '@/app/registry';
import { allFindables, answerFor } from '@/core';
import { memberPlace } from './place';
import { urgencyOf } from './urgent';

const LIFE = ['my baby isnt breathing', "my mate od'd on something he wont wake up", 'dad collapsed', 'he wont wake up', 'shes having a fit', 'my son is having a seizure', 'choking', 'my toddler is choking on a grape', 'snake bite', 'my gran has stopped breathing', 'she fainted and is not responding', 'he drank bleach', 'I think I’m having a heart attack', 'my wife’s waters broke', 'there is blood everywhere', 'cant breath', 'a boy is drowning', 'he has been stabbed'];
const SELF = ['i want to end it', 'i dont want to be here anymore', 'i cut my wrists', 'better off dead', 'I want to die', 'thinking about suicide', 'I took all my pills', 'theres no reason to go on', 'I don’t want to wake up', 'they would be better off without me', 'I feel like killing myself', 'cant go on like this'];
const DANGER = ['someone is breaking in', 'he hits me', 'he has a knife', 'there is a man in my house', 'my house is on fire', 'he says he will kill me', 'I am hiding from him', 'I can smell gas', 'my ex keeps following me'];
const CALM = ['centerlink cut me off', 'hit me up', 'want to hit the beach', 'my phone wont wake up', 'my battery is dying', 'how to end it with my boyfriend', 'emergency housing', 'the film about a heart attack', 'learn first aid', 'I killed it at work', 'dying to see the news', 'he beat me at chess', 'stroke of luck', 'I can’t wake up early', 'choir practice', 'fit for work', 'end of the lesson', 'my car broke down', 'drowning in debt', 'the bus hit traffic', 'keep fit'];

it.each([...LIFE.map((s) => [s, 'life']), ...SELF.map((s) => [s, 'self']), ...DANGER.map((s) => [s, 'danger']), ...CALM.map((s) => [s, undefined])])('"%s" is read as %s', (s, urgency) => expect(urgencyOf(s!)).toBe(urgency));

it('shows nothing beside danger to life but help', async () => {
  await memberPlace.put('now', { country: 'AU', region: 'AU-QLD' });
  const all = await allFindables();
  for (const s of [...LIFE, ...SELF]) {
    const a = answerFor(all, s);
    expect(a.rows.map((r) => r.to), s).toEqual(['/services/topic/health']);
  }
  for (const s of SELF) expect(answerFor(all, s).calls[0]?.title, s).toBe('Lifeline');
  for (const s of DANGER.slice(0, 1)) expect(answerFor(all, s).needs).toEqual(['safety']);
});

it.each([
  ['centerlink cut me off', 'money'], ['my husband controls all my money', 'safety'], ['no money for food till thursday', 'food'], ['lost job and flat same week feeling hopeless', 'housing'],
])('"%s" is about %s', async (s, need) => expect(answerFor(await allFindables(), s).needs).toContain(need));

it('does not send everyone to a line for one group, and keeps the debt line in reach', async () => {
  await memberPlace.put('now', { country: 'AU', region: 'AU-QLD' });
  const calls = answerFor(await allFindables(), 'no money for food till thursday').calls.map((c) => c.title);
  expect(calls[0]).toBe('National Debt Helpline');
});

it.each(['want to hit the beach', 'how do volcanoes work', 'buy a second hand fridge', 'who won the cricket'])('"%s" never leads to help pages', async (s) => {
  const a = answerFor(await allFindables(), s);
  expect([...a.calls, ...a.rows, ...a.topics].filter((r) => r.to.startsWith('/services')), s).toEqual([]);
});
