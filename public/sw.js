const CACHE_VERSION = 'kerls-cache-v2';
const SHELL_URLS = ['/', '/journey', '/images/album-art.webp', '/images/promo-05.webp'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(SHELL_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // Never intercept Range media requests so scrubbing works cleanly
  if (request.headers.has('range')) return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;

  // Always bypass portal APIs, portal pages, and streamed local audio/video
  if (
    isSameOrigin &&
    (url.pathname.startsWith('/api/portal-') ||
      url.pathname.startsWith('/api/') ||
      url.pathname === '/portal' ||
      url.pathname === '/admin' ||
      url.pathname.startsWith('/audio/') ||
      url.pathname.startsWith('/video/'))
  ) {
    return;
  }

  const isGoogleFonts =
    url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com';
  const isVercelBlob = url.hostname.endsWith('.public.blob.vercel-storage.com');
  const isImageExt = /\.(webp|png|jpe?g|avif|gif|svg)(\?|$)/i.test(url.pathname);

  // Skip caching Blob audio/video streams so playback & range seeking remain untouched
  if (isVercelBlob && !isImageExt) {
    return;
  }

  // 1. HTML navigation requests: network-first with cached shell fallback
  if (isSameOrigin && request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('/')))
    );
    return;
  }

  // 2. Hashed Vite chunks (/assets/*.js, *.css): immutable cache-first
  if (isSameOrigin && url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // 3. Static images, uploaded Blob images & Google Fonts: stale-while-revalidate
  if (
    (isSameOrigin && (url.pathname.startsWith('/images/') || url.pathname.startsWith('/uploads/'))) ||
    (isVercelBlob && isImageExt) ||
    isGoogleFonts
  ) {
    event.respondWith(
      caches.open(CACHE_VERSION).then((cache) =>
        cache.match(request).then((cached) => {
          const networkFetch = fetch(request)
            .then((response) => {
              if (response.ok || response.type === 'opaque') {
                cache.put(request, response.clone());
              }
              return response;
            })
            .catch(() => cached);
          return cached || networkFetch;
        })
      )
    );
  }
});
