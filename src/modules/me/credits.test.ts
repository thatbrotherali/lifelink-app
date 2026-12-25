import { describe, expect, it } from 'vitest';
import { useModuleInTests } from '@/test';
import { balanceOf, credits, record } from './credits';
import me from './index';

useModuleInTests(me);

describe('Civic Credits demo', () => {
  it('adds, uses, and never goes below zero', async () => {
    expect(await record('tools')).toBe(false);
    await record('garden');
    expect(await record('tools')).toBe(true);
    expect(await record('workshop')).toBe(false);
    const entries = await credits.list();
    expect(entries.map((e) => e.value.activity)).toEqual(['garden', 'tools']);
    expect(balanceOf(entries)).toBe(2);
  });
});
