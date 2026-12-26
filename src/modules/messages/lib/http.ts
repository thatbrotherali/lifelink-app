/**
 * The few requests made before the messaging library is loaded: finding the server, creating an
 * account, signing in and out. Small on purpose, so nobody downloads the library just to look.
 */
import { MessagingError } from './errors';

export interface Credentials {
  userId: string;
  deviceId: string;
  accessToken: string;
}
interface Reply {
  status: number;
  body: Record<string, unknown> & { errcode?: string };
}

/** Shown to other members next to the account's keys, so it says nothing about the device. */
const DEVICE_NAME = 'LifeLink';
const API = '/_matrix/client';

async function call(server: string, method: string, path: string, body?: unknown, token?: string): Promise<Reply> {
  let response: Response;
  try {
    response = await fetch(server + API + path, {
      method,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      // A server that sends us elsewhere would be one the member was not told about.
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new MessagingError(navigator.onLine === false ? 'offline' : 'unreachable');
  }
  try {
    return { status: response.status, body: (await response.json()) as Reply['body'] };
  } catch {
    throw new MessagingError(response.status >= 500 ? 'unreachable' : 'not-a-server');
  }
}

function fail({ status, body }: Reply): never {
  const known = {
    M_LIMIT_EXCEEDED: 'too-many-tries', M_USER_IN_USE: 'name-taken', M_EXCLUSIVE: 'name-taken', M_INVALID_USERNAME: 'name-bad',
    M_WEAK_PASSWORD: 'password-weak', M_PASSWORD_TOO_SHORT: 'password-weak',
  } as const;
  throw new MessagingError(known[body.errcode as keyof typeof known] ?? (status >= 500 ? 'unreachable' : 'other'), body.errcode);
}

/** Resolves if a messaging server answers at this address. */
export async function checkServer(server: string): Promise<void> {
  const { status, body } = await call(server, 'GET', '/versions');
  if (status !== 200 || !Array.isArray(body.versions)) throw new MessagingError('not-a-server');
}

function credentials(body: Reply['body']): Credentials {
  const { user_id: userId, device_id: deviceId, access_token: accessToken } = body;
  if (typeof userId !== 'string' || typeof deviceId !== 'string' || typeof accessToken !== 'string') throw new MessagingError('not-a-server');
  return { userId, deviceId, accessToken };
}

export async function signIn(server: string, user: string, password: string): Promise<Credentials> {
  const reply = await call(server, 'POST', '/v3/login', {
    type: 'm.login.password',
    identifier: { type: 'm.id.user', user: user.trim() },
    password,
    initial_device_display_name: DEVICE_NAME,
  });
  if (reply.body.errcode === 'M_FORBIDDEN' || reply.body.errcode === 'M_USER_DEACTIVATED') throw new MessagingError('wrong-login');
  if (reply.status !== 200) fail(reply);
  return credentials(reply.body);
}

const TOKEN_STAGE = 'm.login.registration_token';
const STAGES = [TOKEN_STAGE, 'm.login.dummy'];

/** Creates an account. `invitation` is the token given by whoever runs the server. */
export async function register(server: string, input: { username: string; password: string; invitation: string }): Promise<Credentials> {
  const path = '/v3/register';
  const username = input.username.trim().toLowerCase();
  const invitation = input.invitation.trim();
  // The name alone first: a taken name is then reported before the invitation is used up.
  let reply = await call(server, 'POST', path, { username });
  if (reply.status === 403) throw new MessagingError('closed');
  if (reply.status !== 401) fail(reply);
  const session = reply.body.session;
  const flows = (reply.body.flows ?? []) as { stages: string[] }[];
  const flow = flows.find((f) => f.stages.every((s) => STAGES.includes(s)));
  if (!flow || typeof session !== 'string') throw new MessagingError('unsupported');
  const request = { username, password: input.password, initial_device_display_name: DEVICE_NAME };
  for (const type of flow.stages) {
    const auth = type === TOKEN_STAGE ? { type, token: invitation, session } : { type, session };
    reply = await call(server, 'POST', path, { ...request, auth });
    if (reply.status === 200) return credentials(reply.body);
    const done = (reply.body.completed ?? []) as string[];
    if (reply.status === 401 && !done.includes(type)) throw new MessagingError(type === TOKEN_STAGE ? 'bad-token' : 'unsupported');
    if (reply.status !== 401) fail(reply);
  }
  throw new MessagingError('unsupported');
}

/** Ends this device's session on the server. A session that is already gone counts as success. */
export async function endSession(server: string, accessToken: string): Promise<void> {
  const reply = await call(server, 'POST', '/v3/logout', {}, accessToken);
  if (reply.status !== 200 && reply.body.errcode !== 'M_UNKNOWN_TOKEN') fail(reply);
}
