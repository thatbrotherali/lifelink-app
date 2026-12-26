/** Which AI the member connected, and how. The key is encrypted with their passcode and goes only to that AI. */
import { getStore, vault } from '@/core';
import { anthropic, deviceAi, openAiStyle } from './adapters';
import { AiError, type Ai } from './model';
import providers from './providers.json';

export interface Link { provider: string; name: string; kind: 'openai' | 'anthropic' | 'device'; base?: string; model: string; needsKey: boolean }
export const links = getStore<Link>('ask', 'link');
export const keys = getStore<string>('ask', 'keys');

export async function connect(link: Link, key?: string): Promise<void> {
  if (link.needsKey) await keys.put(link.provider, key ?? '');
  await links.put('now', link);
}
export async function disconnect(): Promise<void> {
  // The key goes too when it can be reached. While locked, it stays encrypted and is replaced or removed later.
  if (vault.getStatus() === 'unlocked') await keys.clear();
  await links.delete('now');
}
export async function aiFor(link: Link): Promise<Ai> {
  if (link.kind === 'device') return deviceAi;
  const key = link.needsKey ? await keys.get(link.provider) : undefined;
  if (link.needsKey && !key) throw new AiError('key');
  return link.kind === 'anthropic' ? anthropic(link.base!, key!, link.model) : openAiStyle(link.base!, key, link.model);
}

/** The models this key may use, the likely best choice first. Also proves that the key works. */
export async function modelsOf(p: { kind: string; base: string; prefer?: string }, key?: string): Promise<string[]> {
  const headers: Record<string, string> = p.kind === 'anthropic'
    ? { 'x-api-key': key ?? '', 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }
    : key ? { authorization: `Bearer ${key}` } : {};
  const r = await fetch(`${p.base}/models`, { headers }).catch(() => { throw new AiError(navigator.onLine === false ? 'offline' : 'unreachable'); });
  if (!r.ok) throw new AiError(r.status === 400 || r.status === 401 || r.status === 403 ? 'key' : 'unreachable');
  const data = (await r.json().catch(() => ({}))) as { data?: { id?: string }[] };
  const ids = (data.data ?? []).flatMap((m) => (m.id ? [m.id.replace(/^models\//, '')] : [])).filter((id) => !/embed|whisper|tts|audio|image|vision-|moderation|dall|realtime|transcribe|guard|veo|imagen|aqa|sora/i.test(id));
  if (!ids.length) throw new AiError('strange');
  const liked = (id: string) => (p.prefer && id.includes(p.prefer) ? 1 : 0) - (/preview|exp|\d{8}|lite|nano/.test(id) ? 0.5 : 0);
  return ids.sort((a, b) => liked(b) - liked(a) || b.localeCompare(a, 'en', { numeric: true }));
}

/* ---- Signing in to OpenRouter: LifeLink never sees a password and needs no server ---- */

const WAITING = 'lifelink:ask-signin';
const base64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export async function signInAddress(): Promise<string> {
  const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
  const [verifier, state] = [random(), random()];
  sessionStorage.setItem(WAITING, JSON.stringify({ verifier, state }));
  const challenge = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  const u = new URL(providers.openrouter.signIn);
  u.search = new URLSearchParams({ callback_url: `${location.origin}${location.pathname}`, code_challenge: challenge, code_challenge_method: 'S256', key_label: 'LifeLink', state }).toString();
  return u.href;
}
let returned: { code: string; verifier: string } | undefined;
/** Runs at start-up. Takes the answer out of the address, so that it is not kept in the history. */
export function catchReturn(): void {
  const q = new URLSearchParams(location.search);
  const code = q.get('code');
  if (!code) return;
  const waiting = JSON.parse(sessionStorage.getItem(WAITING) ?? 'null') as { verifier: string; state: string } | null;
  sessionStorage.removeItem(WAITING);
  if (waiting && q.get('state') === waiting.state) returned = { code, verifier: waiting.verifier };
  history.replaceState(null, '', `${location.pathname}#/ask/connect`);
}
export const hasReturned = (): boolean => returned !== undefined;
export async function finishSignIn(): Promise<void> {
  const now = returned;
  returned = undefined;
  if (!now) return;
  const r = await fetch(providers.openrouter.exchange, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: now.code, code_verifier: now.verifier, code_challenge_method: 'S256' }),
  }).catch(() => { throw new AiError('unreachable'); });
  if (!r.ok) throw new AiError('key');
  const { key } = (await r.json()) as { key?: string };
  if (!key) throw new AiError('strange');
  await connect({ provider: 'openrouter', name: providers.openrouter.name, kind: 'openai', base: providers.openrouter.base, model: 'openrouter/free', needsKey: true }, key);
}
