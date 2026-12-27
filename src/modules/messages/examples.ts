import type { AvatarColour } from '@/core';

/** Made-up people. They show how it works before there is a server, and only when the member asks to see them. */
export const EXAMPLES: Record<string, { colour: AvatarColour; group?: boolean }> = {
  ben: { colour: 'moss' }, mum: { colour: 'sand' }, chidi: { colour: 'clay' }, garden: { colour: 'steel', group: true }, lena: { colour: 'ice' }, joseph: { colour: 'plum' },
};

/** The front page with the made-up people on it. In the address, so that Back from one of them leads to the others. */
export const EXAMPLES_PATH = '/messages?example=1';
