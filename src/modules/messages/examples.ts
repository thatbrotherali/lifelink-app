import type { AvatarColour } from '@/core';

/** Made-up people, the same as on Home. They show how it works before there is a server. */
export const EXAMPLES: Record<string, { colour: AvatarColour; group?: boolean }> = {
  ben: { colour: 'moss' }, mum: { colour: 'sand' }, chidi: { colour: 'clay' }, garden: { colour: 'steel', group: true }, lena: { colour: 'ice' }, joseph: { colour: 'plum' },
};
