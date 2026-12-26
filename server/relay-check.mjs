#!/usr/bin/env node
/**
 * Checks the call relay by using it: two pretend callers, sound from one to the other, and attempts to reach places
 * that the relay must refuse. `lifelink test` runs it on the server.
 *
 *   node server/relay-check.mjs --dir <folder of setup.mjs> --host <IPv4 address>    everything, on the server
 *   node server/relay-check.mjs --outside --host chat.example.org                    from another computer, without
 *                                                                       secrets: only whether the relay answers there
 */
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { createSocket } from 'node:dgram';
import { readFileSync } from 'node:fs';
import { connect, isIPv4 } from 'node:net';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

const { values: options } = parseArgs({
  options: { dir: { type: 'string' }, host: { type: 'string' }, port: { type: 'string', default: '3478' }, outside: { type: 'boolean' } },
});
const port = Number(options.port);
const COOKIE = 0x2112a442;
const attribute = (type, value) => {
  const out = Buffer.alloc(4 + Math.ceil(value.length / 4) * 4);
  out.writeUInt16BE(type, 0);
  out.writeUInt16BE(value.length, 2);
  value.copy(out, 4);
  return out;
};
const number = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
};
function packet(type, id, body) {
  const head = Buffer.alloc(8);
  head.writeUInt16BE(type, 0);
  head.writeUInt16BE(body.length, 2);
  head.writeUInt32BE(COOKIE, 4);
  return Buffer.concat([head, id, body]);
}
function read(message) {
  const attributes = new Map();
  for (let at = 20; at + 4 <= message.length;) {
    const length = message.readUInt16BE(at + 2);
    attributes.set(message.readUInt16BE(at), message.subarray(at + 4, at + 4 + length));
    at += 4 + Math.ceil(length / 4) * 4;
  }
  const error = attributes.get(0x0009);
  return { type: message.readUInt16BE(0), id: message.subarray(8, 20).toString('hex'), attributes, code: error ? error[2] * 100 + error[3] : 0 };
}
/** An address as TURN writes it. IPv4 in IPv6 (::ffff:1.2.3.4) is the only IPv6 form needed here. */
function peer(address, peerPort, id) {
  const mapped = address.startsWith('::ffff:');
  const v4 = Buffer.from(address.replace('::ffff:', '').split('.').map(Number));
  const plain = mapped ? Buffer.concat([Buffer.alloc(10), Buffer.from([255, 255]), v4]) : v4;
  const mask = Buffer.concat([number(COOKIE), id]);
  const head = Buffer.from([0, mapped ? 2 : 1, 0, 0]);
  head.writeUInt16BE(peerPort ^ (COOKIE >>> 16), 2);
  return attribute(0x0012, Buffer.concat([head, plain.map((b, i) => b ^ mask[i])]));
}
function relayed(value) {
  const mask = number(COOKIE);
  return { port: value.readUInt16BE(2) ^ (COOKIE >>> 16), address: [...value.subarray(4, 8)].map((b, i) => b ^ mask[i]).join('.') };
}
const transport = attribute(0x0019, Buffer.from([17, 0, 0, 0]));

class Caller {
  waiting = new Map();
  heard = [];
  constructor(host, secret) {
    this.host = host;
    this.username = `${Math.floor(Date.now() / 1000) + 300}:relay-check-${randomBytes(3).toString('hex')}`;
    this.password = secret && createHmac('sha1', secret).update(this.username).digest('base64');
    this.socket = createSocket('udp4');
    this.socket.on('error', () => undefined);
    this.socket.on('message', (raw) => {
      if (raw.length < 20) return;
      const message = read(raw);
      if (message.type === 0x0017) this.heard.push(message.attributes.get(0x0013)?.toString());
      else this.waiting.get(message.id)?.(message);
    });
  }
  send(raw) {
    this.socket.send(raw, port, this.host);
  }
  /** Sends a request up to four times, as packets may get lost. Resolves with nothing when no answer comes. */
  async ask(type, body) {
    const id = randomBytes(12);
    let whole = body(id);
    if (this.key) {
      whole = Buffer.concat([whole, attribute(0x0006, Buffer.from(this.username)), attribute(0x0014, this.realm), attribute(0x0015, this.nonce)]);
      const signed = packet(type, id, whole);
      signed.writeUInt16BE(whole.length + 24, 2);
      whole = Buffer.concat([whole, attribute(0x0008, createHmac('sha1', this.key).update(signed).digest())]);
    }
    const raw = packet(type, id, whole);
    const answer = new Promise((done) => this.waiting.set(id.toString('hex'), done));
    for (let i = 0; i < 4; i++) {
      this.send(raw);
      const result = await Promise.race([answer, new Promise((done) => setTimeout(done, 700))]);
      if (result) return result;
    }
    return undefined;
  }
  async allocate() {
    const first = await this.ask(0x0003, () => transport);
    if (!first) return 'silent';
    if (first.code !== 401) return 'open';
    if (!this.password) return 'asks';
    this.realm = first.attributes.get(0x0014);
    this.nonce = first.attributes.get(0x0015);
    this.key = createHash('md5').update(`${this.username}:${this.realm}:${this.password}`).digest();
    const second = await this.ask(0x0003, () => transport);
    if (second?.type !== 0x0103) return `refused (${second?.code ?? 'no answer'})`;
    this.relay = relayed(second.attributes.get(0x0016));
    return 'works';
  }
  async mayReach(address, peerPort = 9) {
    const answer = await this.ask(0x0008, (id) => peer(address, peerPort, id));
    return answer?.type === 0x0108;
  }
  say(text, to) {
    const id = randomBytes(12);
    this.send(packet(0x0016, id, Buffer.concat([peer(to.address, to.port, id), attribute(0x0013, Buffer.from(text))])));
  }
  async leave() {
    if (this.relay) await this.ask(0x0004, () => attribute(0x000d, number(0)));
    this.socket.close();
  }
}
const overTcp = (host) => new Promise((done) => {
  const socket = connect({ host, port }, () => socket.write(packet(0x0003, randomBytes(12), transport)));
  const end = (result) => {
    socket.destroy();
    done(result);
  };
  socket.setTimeout(4000, () => end(false));
  socket.on('error', () => end(false));
  socket.on('data', (raw) => end(raw.length >= 20 && read(raw).code === 401));
});

let failed = false;
const report = (ok, good, bad) => {
  failed ||= !ok;
  console.log(ok ? `ok    ${good}` : `FAIL  ${bad}`);
};
const { host } = options;
if (!host || (!options.outside && (!options.dir || !isIPv4(host)))) {
  console.error('Use: relay-check.mjs --dir <folder> --host <IPv4 address>, or --outside --host <name>');
  process.exit(2);
}
if (options.outside) {
  const caller = new Caller(host);
  const state = await caller.allocate();
  await caller.leave();
  report(state === 'asks', 'The call relay answers over UDP and asks for a password.', state === 'open' ? 'The call relay asks for no password.' : 'No answer from the call relay over UDP (port 3478).');
} else {
  const secret = /^static-auth-secret=(\S+)$/m.exec(readFileSync(join(options.dir, 'turnserver.conf'), 'utf8'))?.[1];
  const [a, b] = [new Caller(host, secret), new Caller(host, secret)];
  const states = [await a.allocate(), await b.allocate()];
  const works = states.every((s) => s === 'works');
  report(works, 'The call relay answers, asks for a password and accepts the right one.', `The call relay does not work: ${states.find((s) => s !== 'works')}.`);
  if (works) {
    await a.mayReach(b.relay.address, b.relay.port);
    await b.mayReach(a.relay.address, a.relay.port);
    for (let i = 0; i < 10 && !b.heard.includes('hello'); i++) {
      a.say('hello', b.relay);
      await new Promise((done) => setTimeout(done, 200));
    }
    report(b.heard.includes('hello'), 'Sound can travel through the relay from one caller to the other.', 'The relay does not pass anything on between two callers.');
    const open = [];
    for (const place of ['127.0.0.1', '10.0.0.1', '172.17.0.1', '192.168.0.1', '169.254.169.254', '::ffff:127.0.0.1']) if (await a.mayReach(place)) open.push(place);
    report(!open.length, 'The relay refuses to be a way into private networks.', `The relay would let callers reach ${open.join(', ')}. Switch the server off (lifelink stop) and ask for help.`);
  }
  await a.leave();
  await b.leave();
}
report(await overTcp(host), 'The call relay also answers over TCP.', 'No answer from the call relay over TCP (port 3478).');
process.exit(failed ? 1 : 0);
