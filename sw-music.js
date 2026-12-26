/* Added to the generated service worker. Plays saved music without a connection.
   Only tracks the member chose are in this cache: src/modules/create/music/saved.ts puts them there.
   Anything else goes to the network untouched and is never kept.
   Players ask for a file in pieces ("Range"), so pieces of a saved file are answered as pieces. */
const MUSIC_CACHE = 'lifelink-music';
const MUSIC_FOLDER = new URL('./media/music/', self.registration.scope).href;

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(MUSIC_FOLDER) || !request.url.endsWith('.mp3')) return;
  event.respondWith(savedMusic(request));
});

async function savedMusic(request) {
  // Not caches.open, which would create an empty cache.
  const saved = await caches.match(request.url, { cacheName: MUSIC_CACHE }).catch(() => undefined);
  return saved ? piece(saved, request.headers.get('range')) : fetch(request);
}

async function piece(response, range) {
  const blob = await response.blob();
  const size = blob.size;
  const type = response.headers.get('content-type') || 'audio/mpeg';
  const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes' };
  const asked = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  // No range, or one this does not understand, such as several at once: the whole file is a correct answer.
  if (!asked || (!asked[1] && !asked[2])) return new Response(blob, { headers: { ...headers, 'Content-Length': String(size) } });
  // "bytes=-500" means the last 500.
  const from = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]));
  const to = asked[1] && asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1;
  if (from >= size || from > to) return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${size}` } });
  return new Response(blob.slice(from, to + 1, type), {
    status: 206,
    headers: { ...headers, 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': String(to - from + 1) },
  });
}
