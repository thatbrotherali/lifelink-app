import { execFileSync, spawn } from 'node:child_process';
import { closeSync, openSync, readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SERVER = 'http://127.0.0.1:8008';
const answers = () => fetch(`${SERVER}/_matrix/client/versions`).then((r) => r.ok, () => false);

/** Starts a fresh Synapse in a temporary folder and returns what stops and removes it. */
export default async function start() {
  const python = process.env.LIFELINK_SYNAPSE;
  if (!python) throw new Error('Set LIFELINK_SYNAPSE to a Python that has matrix-synapse installed. See server/README.md.');
  if (await answers()) throw new Error('Something already uses port 8008. Stop it first; these tests make their own server.');
  const parent = await mkdtemp(join(tmpdir(), 'lifelink-synapse-'));
  const dir = join(parent, 'data');
  execFileSync(process.execPath, ['server/setup.mjs', '--pip', '--test', '--dir', dir]);
  const log = openSync(join(parent, 'log.txt'), 'w');
  const synapse = spawn(python, ['-m', 'synapse.app.homeserver', '-c', join(dir, 'homeserver.yaml')], { stdio: ['ignore', log, log], cwd: dir });
  closeSync(log);
  const stop = async () => {
    const gone = new Promise((done) => synapse.once('exit', done));
    if (synapse.exitCode === null && synapse.kill()) await gone;
    await rm(parent, { recursive: true, force: true });
  };
  for (let i = 0; i < 60; i++) {
    if (await answers()) {
      process.env.LIFELINK_SERVER_DIR = dir;
      return stop;
    }
    if (synapse.exitCode !== null) break;
    await new Promise((next) => setTimeout(next, 500));
  }
  const text = readFileSync(join(parent, 'log.txt'), 'utf8').slice(-2000);
  await stop();
  throw new Error(`Synapse did not start:\n${text}`);
}
