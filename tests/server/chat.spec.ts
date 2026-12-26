import { readdirSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { png } from './files';
import { expect, introduce, invitation, log, makeRecoveryKey, PASSCODE, PASSWORD, say, SERVER, signIn, signUp, test, toServer, unlock } from './helpers';
import { firstRun } from '../e2e/helpers';

/** Everything the server has written to disk: database, its journal, uploaded files. */
function serverDisk(): string {
  const dir = process.env.LIFELINK_SERVER_DIR!;
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .map((f) => join(dir, f)).filter((f) => statSync(f).isFile()).map((f) => readFileSync(f, 'latin1')).join('\n');
}
/** Every value in every IndexedDB database and in localStorage of this device, as text. */
const deviceDisk = (page: Page) => page.evaluate(async () => {
  const seen: string[] = [JSON.stringify(localStorage), JSON.stringify(sessionStorage)];
  const text = (v: unknown): string => {
    if (v instanceof ArrayBuffer) return new TextDecoder('latin1').decode(v);
    if (ArrayBuffer.isView(v)) return new TextDecoder('latin1').decode(v as Uint8Array);
    if (Array.isArray(v)) return (v.length > 32 && v.every((x) => typeof x === 'number') ? String.fromCharCode(...(v as number[]).slice(0, 60000)) : v.map(text).join(' '));
    if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k}=${text(x)}`).join(' ');
    return String(v);
  };
  for (const { name } of await indexedDB.databases()) {
    const db = await new Promise<IDBDatabase>((done) => { const r = indexedDB.open(name!); r.onsuccess = () => done(r.result); });
    for (const store of db.objectStoreNames) {
      const all = await new Promise<unknown[]>((done) => { const r = db.transaction(store).objectStore(store).getAll(); r.onsuccess = () => done(r.result as unknown[]); });
      seen.push(`${name}/${store}`, ...all.map(text));
    }
    db.close();
  }
  return seen.join('\n');
});

test('invite, accept, both directions, read state, reload; nothing readable on the server', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  await say(amina.page, 'Secret plan quillwort-one');
  await expect(log(ben.page).getByText('Secret plan quillwort-one')).toBeVisible();
  await say(ben.page, 'Agreed quillwort-two');
  await expect(log(amina.page).getByText('Agreed quillwort-two')).toBeVisible();
  await expect(log(amina.page).getByText(/· Read$/)).toBeVisible();
  await amina.page.reload();
  await expect(amina.page.getByText('Messages and calls do not arrive while your private space is locked.')).toBeVisible();
  await unlock(amina.page);
  await expect(log(amina.page).getByText('quillwort-one')).toBeVisible();
  await expect(log(amina.page).getByText('quillwort-two')).toBeVisible();

  // Unread count, on the list and on Home.
  await amina.page.goto('./#/messages');
  await say(ben.page, 'Another one');
  await expect(amina.page.getByRole('link', { name: /Ben Adeyemi.*1 unread/ })).toBeVisible();
  await amina.page.goto('./#/');
  await expect(amina.page.getByText('1 unread message')).toBeVisible();

  const server = serverDisk();
  expect(server).toContain(ben.id); // The check itself works: the server does know who talks to whom.
  expect(server).toContain('m.megolm.v1.aes-sha2');
  expect(server).not.toContain('quillwort');

  // On the device, message texts, names of contacts and the access token are not lying about either.
  await amina.page.waitForTimeout(500);
  const device = await deviceDisk(amina.page);
  expect(device).toContain('matrix-sdk-crypto');
  expect(device).toContain(amina.id);
  expect(device).not.toContain('quillwort');
  expect(device).not.toContain(ben.id);
  expect(device).not.toMatch(/syt_[A-Za-z0-9]/);
});

test('group, reply, photo, file, delete', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  const cleo = await member('Cleo Marsh');
  const { page } = amina;
  await page.goto('./#/messages/new');
  await page.getByRole('radio', { name: 'A group' }).check({ force: true });
  await page.getByLabel('Group name').fill('Garden helpers');
  await page.getByLabel('What it is for').fill('Who waters when');
  for (const id of [ben.id, cleo.id]) {
    await page.getByLabel('Member ID or contact code').fill(id);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByRole('main').getByText(id)).toBeVisible();
  }
  await page.getByRole('button', { name: 'Create the group' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Garden helpers' })).toBeVisible();
  for (const m of [ben, cleo]) {
    await m.page.goto('./#/messages');
    await expect(m.page.getByText('Amina Osei invites you to the group Garden helpers')).toBeVisible();
    await expect(m.page.getByText('Who waters when')).toBeVisible();
    await m.page.getByRole('button', { name: 'Accept' }).click();
    await expect(m.page.getByRole('heading', { level: 1, name: 'Garden helpers' })).toBeVisible();
  }
  await say(ben.page, 'I can do Monday quokka-group');
  await expect(log(page).getByText('quokka-group')).toBeVisible();
  await expect(log(cleo.page).getByText('quokka-group')).toBeVisible();

  await page.getByRole('button', { name: /Options for the message from Ben/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Reply' }).click();
  await say(page, 'Thank you');
  await expect(log(cleo.page).getByText('Answer to Ben Adeyemi: I can do Monday quokka-group')).toBeVisible();

  // A photo is drawn again, which drops hidden details. The original can be sent on purpose.
  await page.getByTestId('file-picker').setInputFiles({ name: 'beds.png', mimeType: 'image/png', buffer: png(64, 48, 'taken at quokka-place') });
  await expect(page.getByLabel('Send the original file')).toBeVisible();
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  const photo = log(cleo.page).getByRole('img', { name: 'Photo from Amina Osei' });
  await expect(photo).toBeVisible();
  expect(await photo.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([64, 48]);
  const bytes = await photo.evaluate(async (i: HTMLImageElement) => new TextDecoder('latin1').decode(await (await fetch(i.src)).arrayBuffer()));
  expect(bytes).not.toContain('quokka-place');

  const text = 'quokka-file: water twice';
  await page.getByTestId('file-picker').setInputFiles({ name: 'plan.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
  await page.getByRole('textbox').fill('The plan');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  const download = cleo.page.waitForEvent('download');
  await log(cleo.page).getByRole('button', { name: 'Save plan.txt' }).click();
  expect(await readFile(await (await download).path(), 'utf8')).toBe(text);

  await page.getByTestId('file-picker').setInputFiles({ name: 'huge.bin', mimeType: 'application/octet-stream', buffer: Buffer.alloc(21 * 1024 * 1024) });
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText('That file is too big. The limit is 20 MB.')).toBeVisible();
  await page.getByRole('button', { name: 'Remove the file' }).click();

  await log(ben.page).getByRole('button', { name: /Options for the message from Ben/ }).click();
  await ben.page.getByRole('dialog').getByRole('button', { name: 'Delete for everyone' }).click();
  await ben.page.getByRole('dialog').getByRole('button', { name: 'Delete for everyone' }).click();
  await expect(log(cleo.page).getByText('Message deleted', { exact: true })).toBeVisible();
  await expect(log(cleo.page).getByText('I can do Monday quokka-group', { exact: true })).toHaveCount(0);

  const server = serverDisk();
  expect(server).toContain('Garden helpers'); // As the app says: the server sees group names.
  expect(server).not.toContain('quokka');

  // Only whoever leads the group may invite and remove.
  await ben.page.getByRole('link', { name: 'Details' }).click();
  await expect(ben.page.getByRole('heading', { name: 'People' })).toBeVisible();
  await expect(ben.page.getByRole('heading', { name: 'Invite someone' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Details' }).click();
  await page.getByRole('button', { name: 'Remove Cleo Marsh' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remove', exact: true }).click();
  await cleo.page.goto('./#/messages');
  await expect(cleo.page.getByText('No conversations yet')).toBeVisible();
});

test('recovery key brings messages back on a new device; without it they stay locked', async ({ member, device }) => {
  const amina = await member('Amina Osei', { recovery: true });
  const key = await makeRecoveryKey(amina.page);
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  await say(ben.page, 'Remember the narwhal');
  await expect(log(amina.page).getByText('Remember the narwhal')).toBeVisible();
  await say(amina.page, 'I will');
  await expect(log(ben.page).getByText('I will')).toBeVisible();
  await amina.page.goto('./#/messages/account');
  await expect(amina.page.getByText(`Your message keys are backed up on ${SERVER}`)).toBeVisible();
  await amina.page.waitForTimeout(12_000); // The backup is made a few seconds after a message.

  const { page } = await device();
  await firstRun(page, { name: 'Amina Osei', passcode: PASSCODE });
  await signIn(page, amina.id.slice(1).split(':')[0]!);
  await expect(page.getByRole('heading', { name: 'This device is not confirmed yet' })).toBeVisible({ timeout: 40_000 });
  await page.goto('./#/messages');
  await page.getByRole('link', { name: /Ben Adeyemi/ }).click();
  await expect(log(page).getByText('This device was added after the message was sent.').first()).toBeVisible();
  await page.goto('./#/messages/recovery');
  const field = page.getByLabel('Recovery key', { exact: true });
  await field.fill('not a key');
  await page.getByRole('button', { name: 'Restore messages' }).click();
  await expect(page.getByText('That is not a complete recovery key.')).toBeVisible();
  await field.fill(key.replaceAll(' ', ''));
  await page.getByRole('button', { name: 'Restore messages' }).click();
  await expect(page.getByText(/^Done\./)).toBeVisible();
  await page.goto('./#/messages');
  await page.getByRole('link', { name: /Ben Adeyemi/ }).click();
  await expect(log(page).getByText('Remember the narwhal')).toBeVisible();
  await expect(log(page).getByText('I will')).toBeVisible();
  await say(page, 'From my new device');
  await expect(log(ben.page).getByText('From my new device')).toBeVisible();
  // The new device may read what comes next, too.
  await say(ben.page, 'Good to have you back');
  await expect(log(page).getByText('Good to have you back')).toBeVisible();
  expect(serverDisk()).not.toContain('narwhal');
  expect(serverDisk()).not.toContain(key.replaceAll(' ', '').slice(0, 20));
});

test('offline: waits, survives a restart, is sent once', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  await say(amina.page, 'Before the tunnel');
  await expect(log(ben.page).getByText('Before the tunnel')).toBeVisible();
  // The messaging software must have been kept by the service worker by now.
  await amina.page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await amina.page.reload();
  await unlock(amina.page);
  await expect(log(amina.page).getByText('Before the tunnel')).toBeVisible();
  await amina.page.waitForTimeout(1500);

  await amina.context.setOffline(true);
  await say(amina.page, 'Written in the tunnel');
  const line = log(amina.page).getByText('Written in the tunnel').locator('..');
  await expect(line.getByText('Waiting to be sent')).toBeVisible();
  await amina.page.reload();
  await unlock(amina.page);
  await expect(log(amina.page).getByText('Before the tunnel')).toBeVisible();
  await expect(line.getByText('Waiting to be sent')).toBeVisible();
  await expect(log(ben.page).getByText('Written in the tunnel')).toHaveCount(0);
  await amina.context.setOffline(false);
  await expect(log(ben.page).getByText('Written in the tunnel')).toBeVisible({ timeout: 60_000 });
  await expect(line.getByText(/Sent|Read/)).toBeVisible();
  await expect(log(amina.page).getByText('Written in the tunnel')).toHaveCount(1);
  await expect(log(ben.page).getByText('Written in the tunnel')).toHaveCount(1);
});

test('decline, block, unblock, leave', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  const ask = async () => {
    await amina.page.goto('./#/messages/new');
    await amina.page.getByLabel('Member ID or contact code').fill(ben.id);
    await amina.page.getByRole('button', { name: 'Find' }).click();
    await amina.page.getByRole('button', { name: 'Invite Ben Adeyemi' }).click();
    await expect(amina.page.getByRole('heading', { level: 1 })).toHaveText('Ben Adeyemi');
  };
  await ask();
  await expect(amina.page.getByText('Ben Adeyemi has not accepted yet.')).toBeVisible();
  await ben.page.goto('./#/messages');
  await ben.page.getByRole('button', { name: 'Decline' }).click();
  await expect(ben.page.getByText('Invitation declined')).toBeVisible();
  await expect(amina.page.getByText('Ben Adeyemi has left this conversation.')).toBeVisible();

  await introduce(amina, ben);
  await say(amina.page, 'First');
  await expect(log(ben.page).getByText('First')).toBeVisible();
  await ben.page.getByRole('link', { name: 'Details' }).click();
  await ben.page.getByRole('button', { name: 'Block Amina Osei' }).click();
  await ben.page.getByRole('dialog').getByRole('button', { name: 'Block', exact: true }).click();
  await expect(ben.page.getByText('No conversations yet')).toBeVisible();
  await expect(amina.page.getByText('Ben Adeyemi has left this conversation.')).toBeVisible();

  await ask(); // A blocked person can still ask, but Ben never hears of it.
  await ben.page.waitForTimeout(3000);
  await expect(ben.page.getByText('wants to talk with you')).toHaveCount(0);
  await ben.page.goto('./#/messages/account');
  await ben.page.getByRole('button', { name: 'Unblock' }).click();
  await expect(ben.page.getByText('Nobody is blocked.')).toBeVisible();

  await amina.page.getByRole('link', { name: 'Details' }).click();
  await amina.page.getByRole('button', { name: 'Leave the conversation' }).click();
  await amina.page.getByRole('dialog').getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(amina.page.getByText('You left the conversation')).toBeVisible();
});

test('contact card: only carries the member ID after consent, and can be read from a picture', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  const { page } = ben;
  const card = async () => {
    await page.goto('./#/me/card');
    const qr = page.getByRole('main').getByRole('img', { name: /QR code/ });
    await expect(qr).toBeVisible();
    return qr.screenshot();
  };
  const scan = async (picture: Buffer) => {
    await amina.page.goto('./#/messages/new');
    await amina.page.getByTestId('code-picture').setInputFiles({ name: 'card.png', mimeType: 'image/png', buffer: picture });
  };
  await scan(await card());
  await expect(amina.page.getByText('That LifeLink card has no member ID on it.')).toBeVisible();
  await page.goto('./#/messages/account');
  await page.getByRole('switch', { name: 'Put my member ID on my LifeLink card' }).click();
  await amina.page.goto('./#/');
  await scan(await card());
  await expect(amina.page.getByText('Ben Adeyemi is on this server')).toBeVisible();
  await expect(amina.page.getByText(ben.id)).toBeVisible();
});

test('comparing emoji confirms the other person on both sides', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  await say(amina.page, 'Shall we compare?');
  await expect(log(ben.page).getByText('Shall we compare?')).toBeVisible();
  await amina.page.getByRole('link', { name: 'Details' }).click();
  await amina.page.getByRole('button', { name: 'Compare emoji' }).click();
  await ben.page.getByRole('dialog').getByRole('button', { name: 'Begin' }).click();
  const shown = (p: Page) => p.getByRole('dialog').locator('ol li').allInnerTexts();
  await expect(amina.page.getByRole('dialog').locator('ol li')).toHaveCount(7);
  await expect(ben.page.getByRole('dialog').locator('ol li')).toHaveCount(7);
  expect(await shown(amina.page)).toEqual(await shown(ben.page));
  await amina.page.getByRole('button', { name: 'They match' }).click();
  await ben.page.getByRole('button', { name: 'They match' }).click();
  for (const p of [amina.page, ben.page]) {
    await expect(p.getByText('Confirmed. Nobody is in between.')).toBeVisible();
    await p.getByRole('button', { name: 'Done' }).click();
  }
  await expect(amina.page.getByText('You have confirmed Ben Adeyemi.')).toBeVisible();
  await expect(ben.page.getByText('Encrypted, Amina Osei confirmed')).toBeVisible();
});

test('refuses to write in a conversation that is not encrypted without a warning', async ({ member, request }) => {
  const amina = await member('Amina Osei');
  // Made the way another app might, directly on the server, as somebody else.
  const eve = await member('Eve Outside');
  const login = await (await request.post(`http://${SERVER}/_matrix/client/v3/login`, { data: { type: 'm.login.password', identifier: { type: 'm.id.user', user: eve.id }, password: PASSWORD } })).json();
  const headers = { authorization: `Bearer ${login.access_token}` };
  const made = await (await request.post(`http://${SERVER}/_matrix/client/v3/createRoom`, { headers, data: { preset: 'private_chat', name: 'Open room', invite: [amina.id] } })).json();
  const { page } = amina;
  await page.goto('./#/messages');
  await expect(page.getByText('This conversation is not encrypted. The server could read it.')).toBeVisible();
  await page.getByRole('button', { name: 'Accept' }).click();
  await expect(page.getByText('This conversation is not encrypted', { exact: true })).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await page.getByRole('button', { name: 'Write here anyway' }).click();
  await say(page, 'Open words');
  await expect(log(page).getByText('Open words')).toBeVisible();
  await expect(log(page).getByText(/· Sent/)).toBeVisible();
  // The same member's own conversations, by contrast, always start encrypted.
  const state = await (await request.get(`http://${SERVER}/_matrix/client/v3/rooms/${made.room_id}/messages?dir=b`, { headers })).text();
  expect(state).toContain('Open words');
});

test('wrong invitation, taken name, used invitation, sign out, two windows', async ({ device, member }) => {
  const amina = await member('Amina Osei');
  const { page } = await device();
  await firstRun(page, { name: 'Dora', passcode: PASSCODE });
  await toServer(page);
  const fill = async (token: string, user: string) => {
    await page.getByLabel('Invitation').fill(token);
    await page.getByLabel('Choose a member name').fill(user);
    await page.getByLabel('Account password', { exact: true }).fill(PASSWORD);
    await page.getByLabel('Type the password again').fill(PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).click();
  };
  const once = invitation();
  await fill('wrong-token', 'dora1');
  await expect(page.getByText('That invitation is not valid.')).toBeVisible();
  await fill(once, amina.id.slice(1).split(':')[0]!);
  await expect(page.getByText('That member name is taken.')).toBeVisible();
  const user = `dora${Math.random().toString(36).slice(2, 7)}`;
  await fill(once, user);
  await expect(page.getByText('Your messages have no safety net')).toBeVisible({ timeout: 40_000 });

  // A second window of the same device must not run at the same time, and can take over.
  const second = await page.context().newPage();
  await second.goto('./#/messages');
  await unlock(second);
  await expect(second.getByText('Messages is open in another window')).toBeVisible();
  await second.getByRole('button', { name: 'Use Messages here' }).click();
  await expect(second.getByText('No conversations yet')).toBeVisible();
  await page.goto('./#/messages');
  await expect(page.getByText('Messages is open in another window')).toBeVisible();
  await second.close();
  await page.getByRole('button', { name: 'Use Messages here' }).click();

  await page.goto('./#/messages/account');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('dialog').getByText('You have no working recovery key on this device.')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByText('Not connected to a messaging server')).toBeVisible();
  const left = await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
  expect(left.filter((n) => n?.includes('matrix'))).toEqual([]);

  const other = await device();
  await firstRun(other.page, { name: 'Late', passcode: PASSCODE });
  await expect(signUp(other.page, `late${Date.now()}`, once)).rejects.toThrow();
  await expect(other.page.getByText('That invitation is not valid.')).toBeVisible();
});

test('earlier messages load on request', async ({ member, device }) => {
  const amina = await member('Amina Osei', { recovery: true });
  const key = await makeRecoveryKey(amina.page);
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  for (let i = 1; i <= 45; i++) await say(amina.page, `Line number ${i}.`);
  await expect(log(ben.page).getByText('Line number 45.')).toBeVisible();
  await amina.page.waitForTimeout(12_000); // Time for the key backup.
  const { page } = await device();
  await firstRun(page, { name: 'Amina Osei', passcode: PASSCODE });
  await signIn(page, amina.id.slice(1).split(':')[0]!);
  await page.getByLabel('Recovery key', { exact: true }).fill(key);
  await page.getByRole('button', { name: 'Restore messages' }).click();
  await expect(page.getByText(/^Done\./)).toBeVisible();
  await page.goto('./#/messages');
  await page.getByRole('link', { name: /^Ben Adeyemi/ }).click();
  await expect(log(page).getByText('Line number 45.')).toBeVisible();
  await expect(log(page).getByText('Line number 1.', { exact: true })).toHaveCount(0);
  const more = page.getByRole('button', { name: 'Show earlier messages' });
  while (await more.count()) {
    await more.click();
    await expect(page.getByRole('button', { name: 'Loading' })).toHaveCount(0);
    await page.waitForTimeout(300);
  }
  await expect(log(page).getByText('Line number 1.', { exact: true })).toBeAttached();
  await expect(page.getByText('This is the beginning of the conversation.')).toBeAttached();
});

test('lost recovery key: start again, contacts are warned; then delete the account', async ({ member, device }) => {
  const amina = await member('Amina Osei', { recovery: true });
  await makeRecoveryKey(amina.page);
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  await say(amina.page, 'Before');
  await expect(log(ben.page).getByText('Before')).toBeVisible();
  const { page } = await device();
  await firstRun(page, { name: 'Amina Osei', passcode: PASSCODE });
  await signIn(page, amina.id.slice(1).split(':')[0]!);
  await page.getByRole('button', { name: 'I have lost my recovery key' }).click();
  await page.getByRole('dialog').getByLabel('Account password').fill('wrong password');
  await page.getByRole('dialog').getByRole('button', { name: 'Start again with new keys' }).click();
  await expect(page.getByText('The member name or password is not right.')).toBeVisible();
  await page.getByRole('dialog').getByLabel('Account password').fill(PASSWORD);
  await page.getByRole('dialog').getByRole('button', { name: 'Start again with new keys' }).click();
  await expect(page.getByRole('heading', { name: 'Your recovery key' })).toBeVisible();
  await expect(ben.page.getByText('The keys of Amina Osei have changed')).toBeVisible();
  await ben.page.getByRole('button', { name: 'I have checked, go on' }).click();
  await expect(ben.page.getByText('The keys of Amina Osei have changed')).toHaveCount(0);

  await page.goto('./#/messages/account');
  await page.getByRole('button', { name: 'Delete account' }).click();
  await page.getByRole('dialog').getByLabel('Account password').fill(PASSWORD);
  await page.getByRole('dialog').getByRole('button', { name: 'Delete account' }).click();
  await expect(page.getByText('Not connected to a messaging server')).toBeVisible();
  // The name was erased with the account, so only the member ID is left.
  await expect(ben.page.getByText(`${amina.id} has left this conversation.`)).toBeVisible();
  // The other device notices that its session is gone.
  await expect(amina.page.getByText('The server ended your session')).toBeVisible({ timeout: 60_000 });
});

test('the circle on Home: real people, unread messages, and one tap to their page', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  await amina.page.goto('./#/');
  const main = amina.page.getByRole('main');
  await expect(main.getByText('These people are made up.')).toHaveCount(0);
  await say(ben.page, 'Are you there?');
  await main.getByRole('link', { name: /Ben/ }).first().click();
  await expect(main.getByRole('heading', { level: 1, name: 'Ben Adeyemi' })).toBeVisible();
  await expect(main.getByText('Are you there?')).toBeVisible();
  await expect(main.getByRole('button', { name: 'Video' })).toBeEnabled();
  await main.getByRole('link', { name: 'Message' }).click();
  await expect(log(amina.page).getByText('Are you there?')).toBeVisible();
  await amina.page.reload();
  await amina.page.goto('./#/');
  await expect(main.getByRole('link', { name: 'Unlock' })).toBeVisible();
  await expect(main.getByRole('link', { name: /Ben/ })).toHaveCount(0);
});
