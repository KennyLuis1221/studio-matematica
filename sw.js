/* Studio Matemática — cache básico do app shell para PWA. */
const CACHE_NAME = 'studio-matematica-shell-v7';
const APP_SHELL = [
  './index.html', './vendor/fonts/fonts.css', './vendor/fonts/inter-latin-wght-normal.woff2', './vendor/fonts/fraunces-latin-wght-normal.woff2', './vendor/fonts/ibm-plex-mono-latin-500-normal.woff2', './vendor/fonts/ibm-plex-mono-latin-600-normal.woff2', './vendor/supabase-2.49.8.js', './vendor/591.supabase.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL.map(path => new Request(new URL(path, self.location.href), {cache:'reload'})));
    // As imagens de prova entram no cache conforme são abertas.
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('studio-matematica-') && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Não intercepta CDN, Google Fonts, Supabase ou outros serviços externos.
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const fresh = await fetch(request, {cache: 'no-store'});
        if (fresh.ok && fresh.headers.get('content-type')?.includes('text/html')) {
          try { await cache.put('./index.html', fresh.clone()); }
          catch (error) { console.warn('Studio: falha ao atualizar a página offline', error.name); }
        }
        return fresh;
      } catch (error) {
        return (await cache.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const fresh = await fetch(request);
      if (fresh && fresh.ok) {
        try { await cache.put(request, fresh.clone()); }
        catch (error) { console.warn('Studio: falha ao guardar recurso offline', error.name); }
      }
      return fresh;
    } catch (error) {
      return Response.error();
    }
  })());
});
