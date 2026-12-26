/** One shape for every AI, whoever runs it. */
import type { Tool } from '@/core';

export interface Call { id: string; name: string; args: Record<string, unknown> }
export type Message =
  | { role: 'user'; text: string }
  | { role: 'assistant'; text: string; calls?: Call[] }
  | { role: 'tool'; id: string; name: string; text: string };
export interface Request { system: string; messages: Message[]; tools: Tool[]; signal: AbortSignal }
export interface Reply { text: string; calls: Call[] }
export type Ai = (request: Request) => Promise<Reply>;

/** Text: `ask.problem.<code>`. */
export type Problem = 'offline' | 'key' | 'credit' | 'busy' | 'refused' | 'unreachable' | 'strange';
export class AiError extends Error {
  constructor(readonly code: Problem) {
    super(code);
  }
}
export const problemOf = (status: number): Problem =>
  status === 401 || status === 403 ? 'key' : status === 402 ? 'credit' : status === 429 ? 'busy' : status >= 500 ? 'unreachable' : 'refused';

export async function post(url: string, headers: Record<string, string>, body: unknown, signal: AbortSignal): Promise<unknown> {
  let r: Response;
  try {
    r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new AiError(navigator.onLine === false ? 'offline' : 'unreachable');
  }
  if (!r.ok) throw new AiError(problemOf(r.status));
  return r.json().catch(() => { throw new AiError('strange'); });
}
export const readArgs = (raw: unknown): Record<string, unknown> => {
  try {
    const v: unknown = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw;
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
