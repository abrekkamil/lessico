// Cache the shell so the app opens with no signal. The collection itself
// lives in IndexedDB, not here.
const CACHE = 'lessico-v11';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg',
               './reading/it.json', './reading/tr.json', './grammar/index.json'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    // Grammar topics are listed in data, so every published lesson stays
    // available offline without maintaining a second hard-coded file list.
    try {
      const response = await cache.match('./grammar/index.json');
      const index = response && await response.json();
      await Promise.all((index?.topics || [])
        .filter(topic => topic.status === 'ready' && topic.file)
        .map(topic => cache.add(`./grammar/${topic.file}`).catch(() => {})));
    } catch (_) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then(response => {
        const copy = response.clone();
        caches.open(CACHE).then(c => c.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request).then(r => r || caches.match('./index.html')))
  );
});
