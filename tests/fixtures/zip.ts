/** Makes zip files for tests, including dishonest ones. Never used by the app. */
import { crc32, deflateRawSync } from 'node:zlib';

export interface ZipInput {
  name: string;
  data: string | Uint8Array;
  /** Lies told in the list of contents. */
  claim?: { size?: number; crc?: number; offset?: number };
  flags?: number;
  mode?: number;
  store?: boolean;
}

export function makeZip(files: ZipInput[]): Uint8Array<ArrayBuffer> {
  const parts: Buffer[] = [];
  const list: Buffer[] = [];
  let at = 0;
  for (const f of files) {
    const data = Buffer.from(f.data as string);
    const packed = f.store ? data : deflateRawSync(data);
    const name = Buffer.from(f.name);
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0);
    common.writeUInt16LE((f.flags ?? 0) | 0x800, 2);
    common.writeUInt16LE(f.store ? 0 : 8, 4);
    common.writeUInt32LE(f.claim?.crc ?? crc32(data), 10);
    common.writeUInt32LE(packed.length, 14);
    common.writeUInt32LE(f.claim?.size ?? data.length, 18);
    common.writeUInt16LE(name.length, 22);
    const local = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), common, name, packed]);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(0x031e, 4);
    common.copy(entry, 6);
    entry.writeUInt32LE(((f.mode ?? 0) << 16) >>> 0, 38);
    entry.writeUInt32LE(f.claim?.offset ?? at, 42);
    list.push(Buffer.concat([entry, name]));
    parts.push(local);
    at += local.length;
  }
  const contents = Buffer.concat(list);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(contents.length, 12);
  end.writeUInt32LE(at, 16);
  return new Uint8Array(Buffer.concat([...parts, contents, end]));
}
