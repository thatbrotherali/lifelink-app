import { expect, it } from 'vitest';
import { useModuleInTests } from '@/test';
import learn from './index';
import { finishLesson } from './progress';
import { record } from './record';

useModuleInTests(learn);

it('puts finished lessons in My record, but a half-finished course is never "done"', async () => {
  await finishLesson('carried:digital-basics', 'Digital basics', 'your-phone', ['your-phone', 'spot-scams']);
  const facts = await record();
  expect(facts.find((f) => f.kind === 'now' && f.title === 'Digital basics')?.detail).toBe('Lessons finished: Find your way around a phone');
  expect(facts.filter((f) => f.kind === 'done')).toEqual([]);
  await finishLesson('carried:digital-basics', 'Digital basics', 'spot-scams', ['your-phone', 'spot-scams']);
  expect((await record()).filter((f) => f.kind === 'done').map((f) => f.title)).toEqual(['Digital basics']);
});
