import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

/** Serves a copy of the build from a sub-folder, which also proves that relative paths work. */
test('a new version waits until the member chooses it', async ({ page }) => {
  const folder = await mkdtemp(join(tmpdir(), 'lifelink-'));
  await cp('dist', folder, { recursive: true });
  const server = createServer(async (req, res) => {
    const path = new URL(req.url!, 'http://x').pathname.replace(/^\/some\/folder\//, '') || 'index.html';
    try {
      const body = await readFile(join(folder, path));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((done) => server.listen(0, done));
  const url = `http://localhost:${(server.address() as AddressInfo).port}/some/folder/`;
  try {
    await page.goto(url);
    await page.getByRole('button', { name: 'Get started' }).click();
    await page.getByLabel('Your name').fill('Jo');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Skip for now' }).click();
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await expect(page.getByText('A new version of LifeLink is ready')).toHaveCount(0);

    // Publish "version two": a changed page and a service worker that knows it.
    const html = (await readFile(join(folder, 'index.html'), 'utf8')).replace('<html', '<html data-version="two"');
    await writeFile(join(folder, 'index.html'), html);
    const sw = await readFile(join(folder, 'sw.js'), 'utf8');
    const next = sw.replace(/(url:\s*"index\.html",\s*revision:\s*")[^"]+|(revision:\s*")[^"]+(",\s*url:\s*"index\.html")/, (_m, a?: string, b?: string, c?: string) => (a ? `${a}two` : `${b}two${c}`));
    expect(next).not.toBe(sw);
    await writeFile(join(folder, 'sw.js'), next);
    await page.reload();
    await expect(page.getByText('A new version of LifeLink is ready')).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-version', 'two');
    await page.getByRole('button', { name: 'Later' }).click();
    await page.goto(`${url}#/me/settings`);
    await page.getByRole('button', { name: 'Update now' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-version', 'two');
    await page.goto(url);
    await expect(page.getByRole('heading', { level: 1, name: /Jo$/ })).toBeVisible();
  } finally {
    server.closeAllConnections();
    server.close();
    await rm(folder, { recursive: true, force: true });
  }
});
