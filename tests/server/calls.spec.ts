import type { Page } from '@playwright/test';
import { expect, introduce, log, test, unlock, type Member } from './helpers';

interface Spy {
  spy: { configs: RTCConfiguration[]; peers: RTCPeerConnection[] };
}
/** Remembers every connection the page makes and what it was allowed to use. */
const watch = (m: Member) => m.context.addInitScript(() => {
  const w = window as unknown as Spy;
  w.spy = { configs: [], peers: [] };
  // Chromium's second pretend camera sends no pictures through a call (tried without LifeLink too). Leave it out.
  const list = navigator.mediaDevices.enumerateDevices.bind(navigator.mediaDevices);
  navigator.mediaDevices.enumerateDevices = async () => (await list()).filter((d) => d.label !== 'fake_device_1');
  const Real = window.RTCPeerConnection;
  window.RTCPeerConnection = class extends Real {
    constructor(config?: RTCConfiguration) {
      super(config);
      w.spy.configs.push(JSON.parse(JSON.stringify(config ?? {})) as RTCConfiguration);
      w.spy.peers.push(this);
    }
  };
});
const received = (page: Page, kind: 'audio' | 'video') => page.evaluate(async (k) => {
  const peer = (window as unknown as Spy).spy.peers.at(-1);
  let bytes = 0;
  (await peer?.getStats())?.forEach((s: { type: string; kind?: string; bytesReceived?: number }) => {
    if (s.type === 'inbound-rtp' && s.kind === k) bytes += s.bytesReceived ?? 0;
  });
  return bytes;
}, kind);
async function flows(page: Page, kind: 'audio' | 'video') {
  await expect.poll(() => received(page, kind)).toBeGreaterThan(1000);
  const before = await received(page, kind);
  await expect.poll(() => received(page, kind)).toBeGreaterThan(before + 1000);
}

async function pair(member: (name: string) => Promise<Member>) {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  for (const m of [amina, ben]) {
    await watch(m);
    await m.page.reload();
    await unlock(m.page);
    await expect(m.page.getByRole('button', { name: 'Voice call' })).toBeVisible();
  }
  return { amina, ben };
}
const configs = (page: Page) => page.evaluate(() => (window as unknown as Spy).spy.configs);

test('voice call: ring, answer, sound both ways, mute, make small, hang up', async ({ member }) => {
  const { amina, ben } = await pair(member);
  await ben.page.goto('./#/learn'); // Calls ring wherever the member is.
  await amina.page.getByRole('button', { name: 'Voice call' }).click();
  await expect(amina.page.getByRole('dialog').getByText('Ringing')).toBeVisible();
  await expect(ben.page.getByText('Voice call for you')).toBeVisible();
  await ben.page.getByRole('button', { name: 'Answer' }).click();
  for (const p of [amina.page, ben.page]) await expect(p.getByRole('dialog').getByText(/^0:\d\d$/)).toBeVisible();
  await flows(amina.page, 'audio');
  await flows(ben.page, 'audio');
  expect(await received(ben.page, 'video')).toBe(0);
  // The sound really reaches a player that is running.
  expect(await ben.page.locator('audio[data-call-audio]').evaluate((a: HTMLAudioElement) => !a.paused && !a.muted && (a.srcObject as MediaStream).getAudioTracks().length)).toBe(1);

  await amina.page.getByRole('button', { name: 'Mute' }).click();
  await expect(amina.page.getByRole('button', { name: 'Unmute' })).toBeVisible();
  expect(await amina.page.evaluate(() => (window as unknown as Spy).spy.peers.at(-1)!.getSenders().find((s) => s.track?.kind === 'audio')!.track!.enabled)).toBe(false);

  await ben.page.getByRole('button', { name: 'Make the call small' }).click();
  await ben.page.getByRole('link', { name: 'SOS' }).click(); // The rest of the app stays within reach.
  await expect(ben.page.getByRole('heading', { level: 1 })).toBeVisible();
  await ben.page.getByRole('button', { name: 'Hang up' }).click();
  await expect(amina.page.getByText('Call ended')).toBeVisible();
  await amina.page.getByRole('button', { name: 'Close' }).click();
  await expect(log(amina.page).getByText(/^Voice call, 0:\d\d/)).toBeVisible();

  // No server was named, so none was used. Above all no public one.
  for (const p of [amina.page, ben.page]) for (const c of await configs(p)) expect(c.iceServers ?? []).toEqual([]);
});

test('video call: picture both ways, camera off, other camera', async ({ member }) => {
  const { amina, ben } = await pair(member);
  await amina.page.getByRole('button', { name: 'Video call', exact: true }).click();
  await ben.page.getByRole('button', { name: 'Answer' }).click();
  await flows(amina.page, 'video');
  await flows(ben.page, 'video');
  await flows(ben.page, 'audio');
  const picture = ben.page.getByLabel('Picture of Amina Osei');
  await expect.poll(() => picture.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
  await expect(ben.page.getByLabel('Your picture')).toBeVisible();

  const track = () => amina.page.evaluate(() => (window as unknown as Spy).spy.peers.at(-1)!.getSenders().find((s) => s.track?.kind === 'video')?.track?.getSettings().deviceId);
  const first = await track();
  await amina.page.getByRole('button', { name: 'Other camera' }).click();
  await expect.poll(track).not.toBe(first);
  await flows(ben.page, 'video');

  await amina.page.getByRole('button', { name: 'Camera off' }).click();
  await expect(picture).toHaveCount(0);
  await amina.page.getByRole('button', { name: 'Camera on' }).click();
  await expect(picture).toBeVisible();
  await amina.page.getByRole('button', { name: 'Hang up' }).click();
  await expect(ben.page.getByText('Call ended')).toBeVisible();
});

test('decline, missed call, refused microphone', async ({ member }) => {
  const { amina, ben } = await pair(member);
  const call = () => amina.page.getByRole('button', { name: 'Voice call' }).click();
  await call();
  await ben.page.getByRole('button', { name: 'Decline' }).click();
  await expect(amina.page.getByText('Declined, or busy')).toBeVisible();
  await amina.page.getByRole('button', { name: 'Close' }).click();
  await expect(log(ben.page).getByText(/Voice call, declined/)).toBeVisible();

  await call();
  await expect(ben.page.getByText('Voice call for you')).toBeVisible();
  await amina.page.getByRole('button', { name: 'Hang up' }).click();
  await expect(ben.page.getByRole('dialog').getByText('Missed call')).toBeVisible();
  await ben.page.getByRole('button', { name: 'Close' }).click();
  await expect(log(ben.page).getByText(/Missed voice call/)).toBeVisible();

  await amina.page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Permission denied', 'NotAllowedError'));
  });
  await call();
  await expect(amina.page.getByText('No microphone or camera')).toBeVisible();
  await expect(amina.page.getByText(/LifeLink could not use the microphone or camera/)).toBeVisible();
  await expect(ben.page.getByText('Voice call for you')).toHaveCount(0);
});

test('uses the relay the server names, only that one, and can insist on it', async ({ member }) => {
  const amina = await member('Amina Osei');
  const ben = await member('Ben Adeyemi');
  await introduce(amina, ben);
  await watch(amina);
  const relay = { username: 'u', password: 'p', uris: ['turn:127.0.0.1:3478?transport=udp'], ttl: 3600 };
  await amina.context.route('**/voip/turnServer', (r) => r.fulfill({ json: relay, headers: { 'access-control-allow-origin': '*' } }));
  await amina.page.goto('./#/messages/account');
  await amina.page.reload();
  await unlock(amina.page);
  await amina.page.getByRole('switch', { name: 'Hide my network address in calls' }).click();
  await amina.page.goto('./#/messages');
  await amina.page.getByRole('link', { name: /Ben Adeyemi/ }).click();
  await amina.page.getByRole('button', { name: 'Voice call' }).click();
  await expect.poll(async () => (await configs(amina.page)).length).toBeGreaterThan(0);
  const [config] = await configs(amina.page);
  expect(config).toMatchObject({ iceTransportPolicy: 'relay', iceServers: [{ urls: relay.uris }] });
  expect(config!.iceServers).toHaveLength(1);
  await amina.page.getByRole('button', { name: 'Hang up' }).click();
});
