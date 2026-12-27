import { afterEach, describe, expect, it, vi } from 'vitest';
import { allTools, bestMatches, type Tool } from '@/core';
import '@/app/registry';
import { anthropic, openAiStyle } from './adapters';
import { AiError, problemOf, readArgs, type Ai, type Message } from './model';
import { converse, forget, goTo, pending } from './talk';
import { isUrgent } from './urgent';

const signal = () => new AbortController().signal;
const tool = (over: Partial<Tool> = {}): Tool => ({ name: 'look', description: 'Looks', input: { type: 'object', properties: {} }, run: async () => ({ text: 'Found it', links: [{ title: 'Budget course', to: '/learn' }] }), ...over });
/** An AI that says these things in turn, and remembers what it was sent. */
const scripted = (...replies: Awaited<ReturnType<Ai>>[]) => {
  const seen: Message[][] = [];
  const ai: Ai = async ({ messages }) => {
    seen.push(structuredClone(messages));
    return replies.shift() ?? { text: 'End', calls: [] };
  };
  return { ai, seen };
};
const call = (name: string, args = {}) => ({ text: '', calls: [{ id: '1', name, args }] });

afterEach(() => { forget(); goTo.current = undefined; vi.unstubAllGlobals(); });

describe('the conversation', () => {
  it('runs a tool, gives its result back, and shows the links the answer names', async () => {
    const { ai, seen } = scripted(call('look'), { text: 'Try the Budget course.', calls: [] });
    const steps: string[] = [];
    const r = await converse(ai, 'money', signal(), [tool()], (s) => steps.push(s));
    expect(r).toEqual({ text: 'Try the Budget course.', links: [{ title: 'Budget course', to: '/learn' }] });
    expect(steps).toEqual(['look']);
    expect(seen[1]!.at(-1)).toEqual({ role: 'tool', id: '1', name: 'look', text: 'Found it' });
  });
  it('asks the member first, and does nothing after a no', async () => {
    const run = vi.fn(async () => ({ text: 'Played' }));
    const { ai, seen } = scripted(call('play'), { text: 'Fine, no music.', calls: [] });
    const done = converse(ai, 'play', signal(), [tool({ name: 'play', confirm: () => 'Play it?', run })], () => undefined);
    await vi.waitFor(() => expect(pending.get()?.text).toBe('Play it?'));
    pending.get()!.answer(false);
    await done;
    expect(run).not.toHaveBeenCalled();
    expect(seen[1]!.at(-1)).toMatchObject({ text: expect.stringContaining('said no') });
  });
  it('opens a page through the shell, survives a made-up tool, and gives up after six steps', async () => {
    const opened: string[] = [];
    goTo.current = (p) => opened.push(p);
    const { ai } = scripted(call('open_page', { address: '/learn/start' }), call('launch_rocket'), { text: 'Done.', calls: [] });
    await converse(ai, 'test me', signal(), await allTools(), () => undefined);
    expect(opened).toEqual(['/learn/start']);
    const forever: Ai = async () => call('look');
    await expect(converse(forever, 'x', signal(), [tool()], () => undefined)).rejects.toBeInstanceOf(AiError);
  });
  it('opens nothing outside LifeLink', async () => {
    const open = (await allTools()).find((t) => t.name === 'open_page')!;
    for (const address of ['https://example.com', '//example.com', 'javascript:alert(1)', '/a b', '/x?y="'])
      expect((await open.run({ address })).open).toBeUndefined();
  });
});

describe('every tool', () => {
  it('has a unique name, a description and an object of arguments; sound asks first', async () => {
    const tools = await allTools();
    expect(tools.length).toBeGreaterThanOrEqual(9);
    expect(new Set(tools.map((t) => t.name)).size).toBe(tools.length);
    for (const t of tools) {
      expect(t.name).toMatch(/^[a-z_]{3,40}$/);
      expect(t.description.length).toBeGreaterThan(15);
      expect(t.input.type).toBe('object');
    }
    expect(tools.find((t) => t.name === 'play_radio')!.confirm!({ station: 'Radio Swiss Jazz' })).toContain('SRG SSR');
  });
});

describe('what is sent', () => {
  const answer = (body: unknown, status = 200) => {
    const f = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal('fetch', f);
    return f;
  };
  const sent = (f: ReturnType<typeof answer>) => JSON.parse(f.mock.calls[0]![1].body as string) as { messages: { role: string; content: unknown; tool_calls?: unknown }[] };
  const messages: Message[] = [{ role: 'user', text: 'Hi' }, { role: 'assistant', text: '', calls: [{ id: 'a', name: 'look', args: { x: 1 } }] }, { role: 'tool', id: 'a', name: 'look', text: 'R' }];

  it('speaks OpenAI’s format', async () => {
    const f = answer({ choices: [{ message: { content: null, tool_calls: [{ id: 'b', function: { name: 'look', arguments: '{"x":2}' } }] } }] });
    const r = await openAiStyle('https://ai.test/v1', 'k', 'm')({ system: 'S', messages, tools: [tool()], signal: signal() });
    expect(r).toEqual({ text: '', calls: [{ id: 'b', name: 'look', args: { x: 2 } }] });
    expect(f.mock.calls[0]![0]).toBe('https://ai.test/v1/chat/completions');
    expect(sent(f).messages.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'tool']);
  });
  it('speaks Anthropic’s format', async () => {
    const f = answer({ content: [{ type: 'text', text: 'Yes' }, { type: 'tool_use', id: 'c', name: 'look', input: {} }] });
    const r = await anthropic('https://ai.test/v1', 'k', 'm')({ system: 'S', messages, tools: [tool()], signal: signal() });
    expect(r).toEqual({ text: 'Yes', calls: [{ id: 'c', name: 'look', args: {} }] });
    expect(sent(f).messages.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
  });
  it('names the problem', async () => {
    answer({}, 402);
    await expect(openAiStyle('https://ai.test/v1', 'k', 'm')({ system: '', messages, tools: [], signal: signal() })).rejects.toMatchObject({ code: 'credit' });
    expect([401, 429, 500, 400].map(problemOf)).toEqual(['key', 'busy', 'unreachable', 'refused']);
    expect(readArgs('not json')).toEqual({});
  });
});

describe('without an AI', () => {
  const items = [
    { title: 'A place to live', to: '/housing', words: 'rent landlord homeless' },
    { title: 'Breathing', to: '/breathing', words: 'calm stress sleep' },
    { title: 'Maths course', to: '/maths', words: 'numbers' },
  ];
  it('finds the right place for a whole sentence', () => {
    expect(bestMatches(items, 'I can’t pay my rent. Who can help me?')[0]!.to).toBe('/housing');
    expect(bestMatches(items, 'I feel stressed and can’t sleep')[0]!.to).toBe('/breathing');
    expect(bestMatches(items, 'what is the')).toEqual([]);
  });
  it('sees an emergency, and not in ordinary sentences', () => {
    for (const s of ['I want to die', 'he is hitting me', 'I can’t breathe', 'my dad is having a heart attack', 'I think about suicide', 'I want to hurt myself', 'My husband is hitting me', 'dad beats me', 'he says he will kill me', 'my ex keeps following me']) expect(isUrgent(s), s).toBe(true);
    for (const s of ['I can’t pay my rent', 'play jazz', 'I killed it at work today', 'how do strokes in swimming work', 'dying to see the news', 'kill the music', 'how to beat the heat', 'the bus hit traffic', 'which law protects me']) expect(isUrgent(s), s).toBe(false);
  });
});
