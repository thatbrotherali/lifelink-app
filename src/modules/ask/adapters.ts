import { AiError, post, readArgs, type Ai, type Call, type Message, type Reply } from './model';

const LONGEST = 1200;

/** OpenAI's format, which OpenRouter, Gemini, Mistral, Groq, Ollama, LM Studio and many others also speak. */
export const openAiStyle = (base: string, key: string | undefined, model: string): Ai => async ({ system, messages, tools, signal }) => {
  const said = messages.map((m) =>
    m.role === 'tool' ? { role: 'tool', tool_call_id: m.id, content: m.text }
    : m.role === 'assistant' && m.calls?.length
      ? { role: 'assistant', content: m.text || null, tool_calls: m.calls.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: JSON.stringify(c.args) } })) }
      : { role: m.role, content: m.text });
  const data = (await post(`${base}/chat/completions`, key ? { authorization: `Bearer ${key}` } : {}, {
    model, messages: [{ role: 'system', content: system }, ...said],
    ...(tools.length && { tools: tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input } })) }),
  }, signal)) as { choices?: { message?: { content?: string | null; tool_calls?: { id?: string; function?: { name?: string; arguments?: unknown } }[] } }[] };
  const m = data.choices?.[0]?.message;
  if (!m) throw new AiError('strange');
  const calls = (m.tool_calls ?? []).flatMap((c, i): Call[] => (c.function?.name ? [{ id: c.id || `call-${i}`, name: c.function.name, args: readArgs(c.function.arguments) }] : []));
  return { text: m.content ?? '', calls };
};

export const anthropic = (base: string, key: string, model: string): Ai => async ({ system, messages, tools, signal }) => {
  // Results of tools go back together, in one message from the user.
  const said: { role: 'user' | 'assistant'; content: unknown[] }[] = [];
  const add = (role: 'user' | 'assistant', part: unknown) => {
    const last = said.at(-1);
    if (last?.role === role) last.content.push(part);
    else said.push({ role, content: [part] });
  };
  for (const m of messages) {
    if (m.role === 'tool') add('user', { type: 'tool_result', tool_use_id: m.id, content: m.text });
    else {
      if (m.text) add(m.role, { type: 'text', text: m.text });
      if (m.role === 'assistant') for (const c of m.calls ?? []) add('assistant', { type: 'tool_use', id: c.id, name: c.name, input: c.args });
    }
  }
  // The last header is how Anthropic is told that the key is the member's own, used on their own device.
  const headers = { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
  const data = (await post(`${base}/messages`, headers, {
    model, max_tokens: LONGEST, system, messages: said, ...(tools.length && { tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.input })) }),
  }, signal)) as { content?: { type: string; text?: string; id?: string; name?: string; input?: unknown }[] };
  if (!Array.isArray(data.content)) throw new AiError('strange');
  return {
    text: data.content.filter((c) => c.type === 'text').map((c) => c.text ?? '').join('\n'),
    calls: data.content.flatMap((c): Call[] => (c.type === 'tool_use' && c.id && c.name ? [{ id: c.id, name: c.name, args: readArgs(c.input) }] : [])),
  };
};

/* ---- The browser's own AI: nothing leaves the device ---- */

interface LanguageModelSession { prompt(text: string, options?: { signal?: AbortSignal; responseConstraint?: unknown }): Promise<string>; destroy(): void }
interface LanguageModelApi {
  availability(options?: unknown): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>;
  create(options: { initialPrompts: { role: 'system'; content: string }[]; monitor?: (m: EventTarget) => void; signal?: AbortSignal }): Promise<LanguageModelSession>;
}
const api = () => (globalThis as { LanguageModel?: LanguageModelApi }).LanguageModel;
export const deviceAiState = async () => (await api()?.availability().catch(() => 'unavailable' as const)) ?? 'unavailable';
export async function prepareDeviceAi(onProgress: (share: number) => void): Promise<void> {
  const session = await api()!.create({ initialPrompts: [], monitor: (m) => m.addEventListener('downloadprogress', (e) => onProgress((e as ProgressEvent).loaded)) });
  session.destroy();
}
/** It has no tools of its own, so it answers in a fixed form: either one tool to use, or what to say. */
export const deviceAi: Ai = async ({ system, messages, tools, signal }): Promise<Reply> => {
  const model = api();
  if (!model) throw new AiError('unreachable');
  const list = tools.map((t) => `${t.name}(${JSON.stringify(t.input.properties)}): ${t.description}`).join('\n');
  const session = await model.create({ signal, initialPrompts: [{ role: 'system', content: `${system}\n\nTools:\n${list}\n\nAnswer in JSON. To use a tool, fill "tool" and "args" and leave "say" empty. Otherwise fill only "say".` }] });
  try {
    const line = (m: Message) => (m.role === 'tool' ? `Result of ${m.name}: ${m.text}` : m.role === 'user' ? `Member: ${m.text}` : `You: ${m.text}${m.calls?.length ? ` [used ${m.calls.map((c) => c.name).join(', ')}]` : ''}`);
    const raw = await session.prompt(messages.map(line).join('\n\n'), {
      signal,
      responseConstraint: { type: 'object', properties: { say: { type: 'string' }, tool: { type: 'string', enum: ['', ...tools.map((t) => t.name)] }, args: { type: 'object' } }, required: ['say', 'tool'] },
    });
    const v = readArgs(raw);
    const tool = typeof v.tool === 'string' ? v.tool : '';
    return { text: typeof v.say === 'string' ? v.say : '', calls: tool ? [{ id: `device-${messages.length}`, name: tool, args: readArgs(v.args) }] : [] };
  } finally {
    session.destroy();
  }
};
