/**
 * Turns stored values into JSON and back without losing anything. Used for encrypted records and the
 * export file. Dates, binary data and files are tagged; anything that JSON would silently drop or
 * change (functions, class instances, NaN) is refused so that data loss is loud.
 */
const TAG = '$lifelink';

export function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

export function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

const tagOf = (v: unknown) => Object.prototype.toString.call(v).slice(8, -1);

export async function encodeValue(value: unknown): Promise<unknown> {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('Cannot store NaN or Infinity');
    return value;
  }
  if (typeof value === 'object') {
    const kind = tagOf(value);
    if (Array.isArray(value)) return Promise.all(value.map((v) => encodeValue(v ?? null)));
    if (kind === 'Date') return { [TAG]: 'date', v: (value as Date).toISOString() };
    if (kind === 'Uint8Array') return { [TAG]: 'bytes', v: toBase64(value as Uint8Array) };
    if (kind === 'ArrayBuffer')
      return { [TAG]: 'buffer', v: toBase64(new Uint8Array(value as ArrayBuffer)) };
    if (kind === 'Blob' || kind === 'File') {
      const blob = value as Blob;
      const v = toBase64(new Uint8Array(await blob.arrayBuffer()));
      return { [TAG]: 'blob', type: blob.type, v };
    }
    const proto = Object.getPrototypeOf(value) as object | null;
    if (kind === 'Object' && (proto === null || Object.getPrototypeOf(proto) === null)) {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        if (v !== undefined) out[k] = await encodeValue(v);
      }
      // A member's own object that happens to use our tag is wrapped so it survives the round trip.
      return TAG in out ? { [TAG]: 'object', v: Object.entries(out) } : out;
    }
    throw new TypeError(`Cannot store a value of type ${kind}`);
  }
  throw new TypeError(`Cannot store a value of type ${typeof value}`);
}

export function decodeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(decodeValue);
  if (value === null || typeof value !== 'object') return value;
  const o = value as Record<string, unknown>;
  switch (o[TAG]) {
    case undefined:
      return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, decodeValue(v)]));
    case 'date':
      return new Date(o.v as string);
    case 'bytes':
      return fromBase64(o.v as string);
    case 'buffer':
      return fromBase64(o.v as string).buffer;
    case 'blob':
      return new Blob([fromBase64(o.v as string)], { type: o.type as string });
    case 'object':
      return Object.fromEntries((o.v as [string, unknown][]).map(([k, v]) => [k, decodeValue(v)]));
    default:
      throw new TypeError('Unknown stored value type');
  }
}
