/**
 * A small, strict zip reader for untrusted files. It unpacks nothing until asked for one named
 * entry, counts the bytes that really come out, and stops at a limit whatever the file claims.
 * Unusual features (encryption, zip64, split archives, links) are refused.
 */
import { ImportError, LIMITS } from './errors';

interface Entry {
  name: string;
  method: number;
  crc: number;
  packed: number;
  size: number;
  offset: number;
}

export interface Zip {
  names: string[];
  has(name: string): boolean;
  /** Unpacked size the file claims. Only a hint: `read` enforces the limit itself. */
  sizeOf(name: string): number;
  read(name: string, maxBytes: number): Promise<Uint8Array<ArrayBuffer>>;
}

const damaged = (detail: string) => new ImportError('damaged', detail);

export async function openZip(file: Blob): Promise<Zip> {
  if (file.size > LIMITS.fileBytes) throw new ImportError('too-big');
  const slice = async (from: number, to: number) => new Uint8Array(await file.slice(from, to).arrayBuffer());

  // The list of contents is at the end, after which only a comment of up to 65,535 bytes may follow.
  const tailStart = Math.max(0, file.size - 65_557);
  const tail = await slice(tailStart, file.size);
  const tv = new DataView(tail.buffer);
  let end = -1;
  for (let i = tail.length - 22; i >= 0; i--) {
    if (tv.getUint32(i, true) === 0x06054b50 && i + 22 + tv.getUint16(i + 20, true) === tail.length) {
      end = i;
      break;
    }
  }
  if (end < 0) throw damaged('no list of contents');
  const count = tv.getUint16(end + 10, true);
  const listSize = tv.getUint32(end + 12, true);
  const listStart = tv.getUint32(end + 16, true);
  if (count > LIMITS.entries) throw new ImportError('too-many');
  if (tv.getUint16(end + 4, true) !== 0 || tv.getUint16(end + 8, true) !== count) throw damaged('split or zip64');
  if (listStart + listSize > tailStart + end) throw damaged('list of contents out of range');

  const list = await slice(listStart, listStart + listSize);
  const lv = new DataView(list.buffer);
  const entries = new Map<string, Entry>();
  let at = 0;
  for (let n = 0; n < count; n++) {
    if (at + 46 > list.length || lv.getUint32(at, true) !== 0x02014b50) throw damaged('bad entry');
    const flags = lv.getUint16(at + 8, true);
    const nameLength = lv.getUint16(at + 28, true);
    const next = at + 46 + nameLength + lv.getUint16(at + 30, true) + lv.getUint16(at + 32, true);
    if (next > list.length) throw damaged('bad entry');
    const entry: Entry = {
      name: decodeName(list.subarray(at + 46, at + 46 + nameLength)),
      method: lv.getUint16(at + 10, true),
      crc: lv.getUint32(at + 16, true),
      packed: lv.getUint32(at + 20, true),
      size: lv.getUint32(at + 24, true),
      offset: lv.getUint32(at + 42, true),
    };
    const unixMode = lv.getUint32(at + 38, true) >>> 16;
    at = next;
    checkName(entry.name);
    if ((unixMode & 0xf000) === 0xa000) throw new ImportError('unsafe-names', 'link');
    if (entry.name.endsWith('/')) continue;
    if (flags & 1) throw new ImportError('locked');
    if (entry.method !== 0 && entry.method !== 8) throw damaged('unknown compression');
    if (entries.has(entry.name)) throw damaged('same name twice');
    if (entry.size > LIMITS.ratioFrom && entry.size > entry.packed * LIMITS.ratio) throw new ImportError('expands');
    entries.set(entry.name, entry);
  }

  // Entries that share the same bytes are how small files unpack to enormous ones.
  let used = 0;
  for (const e of [...entries.values()].sort((a, b) => a.offset - b.offset)) {
    if (e.offset < used || e.offset + 30 + e.packed > listStart) throw damaged('entries overlap');
    used = e.offset + 30 + e.packed;
  }

  return {
    names: [...entries.keys()],
    has: (name) => entries.has(name),
    sizeOf: (name) => entries.get(name)?.size ?? 0,
    async read(name, maxBytes) {
      const e = entries.get(name);
      if (!e) throw damaged(`missing ${name}`);
      const head = await slice(e.offset, e.offset + 30);
      const hv = new DataView(head.buffer);
      if (head.length < 30 || hv.getUint32(0, true) !== 0x04034b50) throw damaged('bad entry start');
      const start = e.offset + 30 + hv.getUint16(26, true) + hv.getUint16(28, true);
      if (start + e.packed > listStart) throw damaged('entry out of range');
      const packed = await slice(start, start + e.packed);
      const out = e.method === 0 ? packed : await inflate(packed, maxBytes);
      if (out.length > maxBytes) throw new ImportError('expands');
      if (out.length !== e.size || crc32(out) !== e.crc) throw damaged(`checksum of ${name}`);
      return out;
    },
  };
}

function decodeName(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Nothing is written to a disk, but a file with such names was not made in good faith. */
function checkName(name: string): void {
  const bad = !name || name.length > 1_000 || /[\0\\]|^\/|^[a-z]:/i.test(name) || name.split('/').includes('..');
  if (bad) throw new ImportError('unsafe-names');
}

/** Fed in small pieces: a piece of 16 kB can never become more than about 16 MB before the check. */
const PIECE = 16 * 1024;

async function inflate(packed: Uint8Array<ArrayBuffer>, maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  let stream: DecompressionStream;
  try {
    stream = new DecompressionStream('deflate-raw');
  } catch {
    throw new ImportError('old-browser');
  }
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();
  const feed = (async () => {
    for (let i = 0; i < packed.length; i += PIECE) await writer.write(packed.subarray(i, i + PIECE));
    await writer.close();
  })();
  feed.catch(() => undefined); // The same failure reaches the reader below.
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > maxBytes) throw new ImportError('expands');
      chunks.push(value);
    }
  } catch (error) {
    void reader.cancel().catch(() => undefined);
    void writer.abort().catch(() => undefined);
    throw error instanceof ImportError ? error : damaged('cannot be unpacked');
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.length;
  }
  return out;
}

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
