/**
 * The owner's recordings are not in the source. When LIFELINK_MEDIA names the folder that holds the .mp3
 * files and tracks.json, `npm run dev`, `npm run preview` and the browser tests serve it at media/music/,
 * the same place as on the published site. Without it, those addresses answer "not found".
 */
import { createReadStream, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export function serveMedia(folder = process.env.LIFELINK_MEDIA): Plugin {
  const answer = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = (req.url ?? '').split('?')[0]!;
    if (!path.startsWith('/media/music/')) return next();
    const name = path.slice('/media/music/'.length);
    const type = /^[a-z\d-]+\.mp3$/.test(name) ? 'audio/mpeg' : name === 'tracks.json' ? 'application/json' : undefined;
    const file = type && folder ? join(folder, name) : undefined;
    const size = file ? statSync(file, { throwIfNoEntry: false })?.size : undefined;
    if (!type || !file || size === undefined) {
      res.statusCode = 404;
      return res.end();
    }
    res.setHeader('Content-Type', type);
    res.setHeader('Accept-Ranges', 'bytes');
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
    const from = range ? Number(range[1]) : 0;
    const to = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (range && from > to) {
      res.statusCode = 416;
      res.setHeader('Content-Range', `bytes */${size}`);
      return res.end();
    }
    if (range) {
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${from}-${to}/${size}`);
    }
    res.setHeader('Content-Length', to - from + 1);
    if (req.method === 'HEAD') return res.end();
    createReadStream(file, { start: from, end: to }).pipe(res);
  };
  return {
    name: 'lifelink-media',
    configureServer: ({ middlewares }) => void middlewares.use(answer),
    configurePreviewServer: ({ middlewares }) => void middlewares.use(answer),
  };
}
