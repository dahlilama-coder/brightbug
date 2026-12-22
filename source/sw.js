// Keeps Brightbug working offline. The version comes from the app's contents, so every change
// to the app makes a new one, and phones replace their saved copy the next time they are online.
// Other sites can share this address, so only caches named brightbug- are ever touched.
const NAME = 'brightbug-{{version}}';
const FILES = ['./', 'manifest.webmanifest', 'icons/192.png', 'icons/512.png', 'icons/maskable.png', 'icons/apple.png'];

addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(NAME);
  await cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' })));
  await skipWaiting();
})()));

addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('brightbug-') && name !== NAME) await caches.delete(name);
  await clients.claim();
})()));

// The app comes from the phone first. News is left alone, so it always comes from the internet.
addEventListener('fetch', e => {
  const url = new URL(e.request.url), scope = new URL('./', location).href;
  if (e.request.method !== 'GET' || !url.href.startsWith(scope) || url.pathname.endsWith('/news.json')) return;
  e.respondWith((async () => {
    const cache = await caches.open(NAME);
    return await cache.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || fetch(e.request);
  })());
});
