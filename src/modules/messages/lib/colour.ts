import { AVATAR_COLOURS, type AvatarColour } from '@/core';

/** Always the same colour for the same person. Their own choice is not sent to the server. */
export function colourOf(id: string): AvatarColour {
  let n = 0;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_COLOURS[n % AVATAR_COLOURS.length]!;
}
