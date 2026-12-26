#!/usr/bin/env node
/**
 * Invitations and accounts on a LifeLink messaging server. Run it on the same computer as the server.
 *
 *   node server/admin.mjs invite [--uses 1] [--days 7]    makes an invitation to create an account
 *   node server/admin.mjs invitations                     lists them
 *   node server/admin.mjs withdraw <invitation>           makes one useless
 *   node server/admin.mjs test-accounts amina ben         made-up accounts with random passwords
 *   node server/admin.mjs reset-password ben              new password, signs ben out everywhere
 *   node server/admin.mjs close-account ben               closes the account for good, and deletes the files it sent
 *   node server/admin.mjs members                         lists the accounts
 *
 *   --dir <folder>   the folder written by setup.mjs (default server/data)
 */
import { createHmac, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { dir: { type: 'string' }, uses: { type: 'string', default: '1' }, days: { type: 'string', default: '7' } },
});
const [command, ...names] = positionals;
const file = join(resolve(options.dir ?? join(here, 'data')), 'admin.json');
const stop = (text) => {
  console.error(text);
  process.exit(1);
};
let settings;
try {
  settings = JSON.parse(readFileSync(file, 'utf8'));
} catch {
  stop(`Cannot read ${file}. Run setup.mjs first, or give its folder with --dir.`);
}

async function call(method, path, body, token) {
  let response;
  try {
    response = await fetch(settings.server + path, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body && JSON.stringify(body),
    });
  } catch {
    stop(`No answer from ${settings.server}. Is the server running?`);
  }
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(json.error ?? `HTTP ${response.status}`), { code: json.errcode });
  return json;
}
const password = () => randomBytes(15).toString('base64url');

async function createAccount(username, secret, admin = false) {
  const { nonce } = await call('GET', '/_synapse/admin/v1/register');
  const mac = createHmac('sha1', settings.sharedSecret).update([nonce, username, secret, admin ? 'admin' : 'notadmin'].join('\0')).digest('hex');
  return call('POST', '/_synapse/admin/v1/register', { nonce, username, password: secret, admin, mac });
}

/** One administrator account, made on first use. Its password stays in admin.json. */
async function adminToken() {
  if (!settings.admin) {
    const admin = { user: `operator-${randomBytes(3).toString('hex')}`, password: password() };
    await createAccount(admin.user, admin.password, true);
    settings.admin = admin;
    writeFileSync(file, JSON.stringify(settings, null, 2) + '\n', { mode: 0o600 });
  }
  const { access_token } = await call('POST', '/_matrix/client/v3/login', {
    type: 'm.login.password', identifier: { type: 'm.id.user', user: settings.admin.user }, password: settings.admin.password,
  });
  return access_token;
}
async function asAdmin(work) {
  const token = await adminToken();
  try {
    return await work((method, path, body) => call(method, `/_synapse/admin${path}`, body, token));
  } finally {
    await call('POST', '/_matrix/client/v3/logout', {}, token).catch(() => undefined);
  }
}
const wholeNumber = (text, what) => {
  const n = Number(text);
  if (!Number.isInteger(n) || n < 1) stop(`--${what} must be a whole number above 0.`);
  return n;
};
const memberId = (name) => (name ? encodeURIComponent(name.startsWith('@') ? name : `@${name}:${settings.name}`) : stop('Say which account.'));
const date = (ms) => (ms ? new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : 'never');

const commands = {
  async invite() {
    const uses = wholeNumber(options.uses, 'uses');
    const expiry_time = Date.now() + wholeNumber(options.days, 'days') * 86_400_000;
    const { token } = await asAdmin((api) => api('POST', '/v1/registration_tokens/new', { uses_allowed: uses, expiry_time, length: 24 }));
    console.log(`Invitation: ${token}\nWorks ${uses === 1 ? 'once' : `${uses} times`}, until ${date(expiry_time)}.`);
  },
  async invitations() {
    const { registration_tokens: all } = await asAdmin((api) => api('GET', '/v1/registration_tokens'));
    if (!all.length) return console.log('There are no invitations.');
    for (const i of all) console.log(`${i.token}  used ${i.completed} of ${i.uses_allowed ?? 'unlimited'}  until ${date(i.expiry_time)}`);
  },
  async withdraw() {
    if (!names[0]) stop('Say which invitation.');
    await asAdmin((api) => api('DELETE', `/v1/registration_tokens/${encodeURIComponent(names[0])}`));
    console.log('Withdrawn.');
  },
  async 'test-accounts'() {
    if (!names.length) stop('Give at least one name.');
    for (const name of names) {
      const secret = password();
      const { user_id } = await createAccount(name.toLowerCase(), secret);
      console.log(`${user_id}  password: ${secret}`);
    }
  },
  async 'reset-password'() {
    const secret = password();
    await asAdmin((api) => api('POST', `/v1/reset_password/${memberId(names[0])}`, { new_password: secret, logout_devices: true }));
    console.log(`New password: ${secret}\nThey are signed out everywhere, and need their recovery key to read earlier messages.`);
  },
  async 'close-account'() {
    const id = memberId(names[0]);
    if (decodeURIComponent(id) === `@${settings.admin?.user}:${settings.name}`) stop('That is the account these commands work with. It has to stay.');
    let files = 0;
    await asAdmin(async (api) => {
      await api('POST', `/v1/deactivate/${id}`, { erase: true });
      for (let deleted = 1; deleted; files += deleted) deleted = (await api('DELETE', `/v1/users/${id}/media?limit=100`)).total;
    });
    console.log(`Closed. Files deleted: ${files}.`);
  },
  async members() {
    await asAdmin(async (api) => {
      for (let from = '0'; from;) {
        const { users, next_token } = await api('GET', `/v2/users?limit=100&from=${from}&deactivated=true`);
        for (const u of users) console.log(`${u.name}${u.admin ? '  (used by these commands)' : ''}${u.deactivated ? '  closed' : ''}`);
        from = next_token;
      }
    });
  },
};
if (!Object.hasOwn(commands, command ?? '')) stop(`Use one of: ${Object.keys(commands).join(', ')}`);
await commands[command]().catch((error) => stop(`That did not work: ${error.message}`));
