/** Stand-ins for the owner's recordings: a short quiet tone for each track, made just before the tests. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import music from '../../src/modules/create/music/tracks.json' with { type: 'json' };

const RATE = 8_000;
export const TONE_SECONDS = 6;

/** A WAV file. Browsers recognise it by its contents, whatever its name says. */
export function tone(seconds: number, frequency: number): Buffer {
  const samples = Math.round(seconds * RATE);
  const out = Buffer.alloc(44 + samples * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + samples * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(RATE, 24);
  out.writeUInt32LE(RATE * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) out.writeInt16LE(Math.round(2_000 * Math.sin((2 * Math.PI * frequency * i) / RATE)), 44 + i * 2);
  return out;
}

export default function makeTones(): void {
  const folder = fileURLToPath(new URL('../../test-results-media/', import.meta.url));
  mkdirSync(folder, { recursive: true });
  music.tracks.forEach((t, i) => writeFileSync(`${folder}${t.id}.mp3`, tone(TONE_SECONDS, 220 + i * 20)));
  writeFileSync(`${folder}tracks.json`, JSON.stringify(music));
}
