// Draws the LifeLink icon (two joined rings) and saves every size into public/.
// Run with `npm run icons` only when the mark changes; the results are committed.
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const PLATE = '#26323a';
const STEEL = '#dfe6ea';
const ICE = '#8fd3ee';

/** scale: share of the canvas the mark spans. radius: corner radius in 100ths. */
function svg({ scale, radius }) {
  const r = 22, w = 9, wide = 15;
  const left = `cx="34.5" cy="50" r="${r}"`, right = `cx="65.5" cy="50" r="${r}"`;
  // Each ring passes over the other once: right over left below, left over right above.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <clipPath id="top"><rect width="100" height="50"/></clipPath>
  <clipPath id="low"><rect y="50" width="100" height="50"/></clipPath>
  <mask id="a" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><circle ${right} fill="none" stroke="#000" stroke-width="${wide}" clip-path="url(#low)"/></mask>
  <mask id="b" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><circle ${left} fill="none" stroke="#000" stroke-width="${wide}" clip-path="url(#top)"/></mask>
  <rect width="100" height="100" rx="${radius}" fill="${PLATE}"/>
  <g transform="translate(50 50) scale(${scale / 0.84}) translate(-50 -50)" fill="none" stroke-width="${w}">
    <circle ${left} stroke="${STEEL}" mask="url(#a)"/>
    <circle ${right} stroke="${ICE}" mask="url(#b)"/>
  </g></svg>`;
}

await mkdir('public/icons', { recursive: true });
await writeFile('public/favicon.svg', svg({ scale: 0.8, radius: 22 }));
const jobs = [
  ['icon-192', 192, { scale: 0.74, radius: 22 }],
  ['icon-512', 512, { scale: 0.74, radius: 22 }],
  ['maskable-512', 512, { scale: 0.58, radius: 0 }],
  ['apple-touch-icon', 180, { scale: 0.7, radius: 0 }],
];
const browser = await chromium.launch({ executablePath: process.env.LIFELINK_CHROMIUM || undefined });
for (const [name, size, opts] of jobs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg(opts)}`);
  await page.screenshot({ path: `public/icons/${name}.png`, omitBackground: true });
  await page.close();
}
await browser.close();
