/** Recognises a picture by its first bytes, never by its name, and reads its size without decoding it. */
export interface Picture {
  type: 'image/png' | 'image/jpeg' | 'image/gif' | 'image/webp';
  width: number;
  height: number;
}

export function readPicture(b: Uint8Array): Picture | undefined {
  if (b.length < 30) return undefined;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const text = (from: number, length: number) => String.fromCharCode(...b.subarray(from, from + length));

  if (v.getUint32(0) === 0x89504e47 && text(12, 4) === 'IHDR')
    return { type: 'image/png', width: v.getUint32(16), height: v.getUint32(20) };
  if (/^GIF8[79]a$/.test(text(0, 6)))
    return { type: 'image/gif', width: v.getUint16(6, true), height: v.getUint16(8, true) };
  if (text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP') {
    const kind = text(12, 4);
    if (kind === 'VP8X')
      return { type: 'image/webp', width: 1 + (v.getUint32(24, true) & 0xffffff), height: 1 + (v.getUint32(26, true) >>> 8) };
    if (kind === 'VP8L') {
      const bits = v.getUint32(21, true);
      return { type: 'image/webp', width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
    }
    if (kind === 'VP8 ')
      return { type: 'image/webp', width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff };
    return undefined;
  }
  if (v.getUint16(0) === 0xffd8) {
    // JPEG: walk the segments until the one that holds the size.
    let at = 2;
    while (at + 9 < b.length) {
      if (b[at] !== 0xff) return undefined;
      const marker = b[at + 1]!;
      if (marker === 0xff) {
        at++;
        continue;
      }
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
        return { type: 'image/jpeg', width: v.getUint16(at + 7), height: v.getUint16(at + 5) };
      at += 2 + v.getUint16(at + 2);
    }
  }
  return undefined;
}
