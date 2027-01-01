// Cache the shell so the app opens with no signal. The collection itself
// lives in IndexedDB, not here.
const CACHE = 'lessico-v123';
const GRAMMAR_ASSET_VERSION = 29;
const grammarAsset = file => `./grammar/${file}?v=${GRAMMAR_ASSET_VERSION}`;
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg',
               './reading/it.json', './reading/tr.json', grammarAsset('index.json'),
               grammarAsset('learning-steps.json'), grammarAsset('example-builds.json'),
               grammarAsset('sentence-practice.json'), grammarAsset('charts.json'), grammarAsset('conjugation.json'),
               './vocabulary/discovery.json?v=1', './vocabulary/say.json?v=1', './vocabulary/start.json?v=1'];
// the app in Italian, with its English lessons: kept only on a phone that uses it
const ITALIAN = ['./it.html', './manifest-it.webmanifest', './vocabulary/english-lessons.json?v=2', './reading/english-from-zero.json?v=1'];

// every grammar lesson the index lists comes too, so a lesson opens offline
// even before it was first opened; one that fails to load does not stop the rest
async function precache() {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL.map(file => new Request(file, { cache: 'reload' })));
  try {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (await caches.match('./it.html') || open.some(page => new URL(page.url).pathname.endsWith('/it.html')))
      await cache.addAll(ITALIAN.map(file => new Request(file, { cache: 'reload' })));
  } catch (e) { /* kept when it is next opened */ }
  try {
    const index = await (await cache.match(grammarAsset('index.json'))).json();
    await Promise.all((index.topics || [])
      .filter(topic => topic.status === 'ready' && topic.file)
      .map(topic => cache.add(new Request(grammarAsset(topic.file), { cache: 'reload' })).catch(() => {})));
  } catch (e) { /* the lessons load when first opened instead */ }
}

self.addEventListener('install', event => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

// a new version clears the old caches, including any database answers an
// earlier version kept
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Only the app's own files are cached. Requests to the database (another
// origin) go straight to the network, so its answers are never stored here
// and, with no signal, they fail as network errors instead of being answered
// with a page.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request, request.mode === 'navigate' ? { cache: 'no-cache' } : undefined)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(c => c.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then(hit => hit ||
        (request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
