import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkServer, endSession, register, signIn } from './http';

const server = 'https' + '://chat.example.org';
const ok = { user_id: '@ben:chat.example.org', device_id: 'DEV', access_token: 'token' };
type Answer = [status: number, body: unknown];
function answers(...list: Answer[]) {
  const mock = vi.fn<typeof fetch>();
  for (const [status, body] of list) mock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', mock);
  return { mock, body: (i: number) => JSON.parse(String(mock.mock.calls[i]![1]!.body)) as Record<string, unknown> };
}
afterEach(() => vi.unstubAllGlobals());
const flows = { session: 's1', flows: [{ stages: ['m.login.registration_token', 'm.login.dummy'] }] };
const who = { username: ' Ben ', password: 'a long password', invitation: ' abc ' };

describe('creating an account', () => {
  it('asks for the name first, then gives the invitation', async () => {
    const { mock, body } = answers([401, flows], [401, { ...flows, completed: ['m.login.registration_token'] }], [200, ok]);
    await expect(register(server, who)).resolves.toEqual({ userId: ok.user_id, deviceId: 'DEV', accessToken: 'token' });
    expect(body(0)).toEqual({ username: 'ben' });
    expect(body(1)).toMatchObject({ username: 'ben', password: who.password, auth: { type: 'm.login.registration_token', token: 'abc', session: 's1' } });
    expect(body(2)).toMatchObject({ auth: { type: 'm.login.dummy', session: 's1' } });
    for (const [url, init] of mock.mock.calls) {
      expect(String(url)).toBe(`${server}/_matrix/client/v3/register`);
      expect(init).toMatchObject({ credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' });
    }
  });
  it.each<[string, Answer[], string]>([
    ['a bad invitation', [[401, flows], [401, { ...flows, completed: [], errcode: 'M_UNAUTHORIZED' }]], 'bad-token'],
    ['a taken name', [[400, { errcode: 'M_USER_IN_USE' }]], 'name-taken'],
    ['a closed server', [[403, { errcode: 'M_FORBIDDEN' }]], 'closed'],
    ['a server that wants something else', [[401, { session: 's', flows: [{ stages: ['m.login.recaptcha'] }] }]], 'unsupported'],
    ['too many tries', [[429, { errcode: 'M_LIMIT_EXCEEDED' }]], 'too-many-tries'],
  ])('explains %s', async (_what, list, code) => {
    answers(...list);
    await expect(register(server, who)).rejects.toMatchObject({ code });
  });
});

it('signs in, and explains a wrong password', async () => {
  answers([200, ok], [403, { errcode: 'M_FORBIDDEN' }]);
  await expect(signIn(server, 'ben', 'x')).resolves.toMatchObject({ accessToken: 'token' });
  await expect(signIn(server, 'ben', 'x')).rejects.toMatchObject({ code: 'wrong-login' });
});

it('recognises what is not a messaging server, and what does not answer', async () => {
  answers([200, { versions: ['v1.11'] }], [200, { hello: 1 }]);
  await expect(checkServer(server)).resolves.toBeUndefined();
  await expect(checkServer(server)).rejects.toMatchObject({ code: 'not-a-server' });
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('failed'))));
  await expect(checkServer(server)).rejects.toMatchObject({ code: 'unreachable' });
});

it('treats a session that is already over as signed out', async () => {
  const { mock } = answers([401, { errcode: 'M_UNKNOWN_TOKEN' }], [500, {}]);
  await expect(endSession(server, 'token')).resolves.toBeUndefined();
  expect(mock.mock.calls[0]![1]!.headers).toMatchObject({ authorization: 'Bearer token' });
  await expect(endSession(server, 'token')).rejects.toMatchObject({ code: 'unreachable' });
});
