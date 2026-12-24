const CACHE = 'tide-erp-v242';
const APP_SHELL_URL = './';
const LOCAL_ASSETS = [
  './app.css?v=172',
  './firebase.js?v=9',
  './db.js?v=123',
  './tax.js?v=94',
  './trash.js?v=97',
  './table-tools.js?v=6',
  './i18n.js?v=5',
  './app.js?v=228',
  './manifest.webmanifest',
  './tide.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];
const CDN_ASSETS = [
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore-compat.js'
];

/**
 * Strip browser `redirected` flag from responses (critical on Vercel `cleanUrls: true`
 * where `/index.html` redirects 308 -> `/` and browsers reject serving a redirected
 * cached response to a navigation request).
 */
async function toCleanResponse(response) {
  if (!response) return response;
  if (!response.redirected) return response;
  const body = await response.arrayBuffer();
  const headers = new Headers(response.headers);
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

async function precacheShellAndAssets(cache) {
  // 1. Fetch canonical root shell ('./') and store clean non-redirected copies under both './' and './index.html'
  try {
    const shellRes = await fetch(new Request(APP_SHELL_URL, { cache: 'reload' }));
    if (shellRes && shellRes.ok) {
      const cleanShell = await toCleanResponse(shellRes);
      await cache.put(APP_SHELL_URL, cleanShell.clone());
      await cache.put('./index.html', cleanShell.clone());
    }
  } catch {}

  // 2. Cache every local static asset resiliently (never let one flaky request abort the entire SW install)
  await Promise.allSettled(LOCAL_ASSETS.map(async (assetUrl) => {
    try {
      const res = await fetch(new Request(assetUrl, { cache: 'reload' }));
      if (res && res.ok) {
        await cache.put(assetUrl, await toCleanResponse(res));
      }
    } catch {}
  }));

  // 3. Cache immutable pinned Firebase SDK CDN scripts so offline startup never hangs or misses Firebase
  await Promise.allSettled(CDN_ASSETS.map(async (cdnUrl) => {
    try {
      const res = await fetch(new Request(cdnUrl, { mode: 'cors', credentials: 'omit' }));
      if (res && (res.ok || res.type === 'opaque')) {
        await cache.put(cdnUrl, res);
      }
    } catch {}
  }));
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => precacheShellAndAssets(cache))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

async function matchAppShell(cache) {
  const fromRoot = await cache.match(APP_SHELL_URL, { ignoreSearch: true });
  if (fromRoot) return toCleanResponse(fromRoot);
  const fromIndex = await cache.match('./index.html', { ignoreSearch: true });
  if (fromIndex) return toCleanResponse(fromIndex);
  return null;
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // 1. Serve pinned Firebase SDK CDN scripts cache-first for instant offline boot
  if (CDN_ASSETS.includes(event.request.url)) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(event.request.url);
        if (cached) return cached;
        try {
          const res = await fetch(event.request);
          if (res && (res.ok || res.type === 'opaque')) {
            cache.put(event.request.url, res.clone());
          }
          return res;
        } catch {
          return new Response('', { status: 200, headers: { 'Content-Type': 'application/javascript' } });
        }
      })
    );
    return;
  }

  // Never intercept other external traffic (Firestore API/WebSocket, Google Fonts, etc.), serverless /api/, or standalone /platform console
  if (url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname === '/platform' || url.pathname === '/platform.html') return;

  // 2. Navigation requests (opening app, refreshing, deep links like /#pos, or old /index.html shortcut)
  const isNavigation = event.request.mode === 'navigate'
    || url.pathname === '/'
    || url.pathname === '/index.html';

  if (isNavigation) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cachedShell = await matchAppShell(cache);

        // Network-first with fast 1.8s timeout; instant offline fallback to clean cached shell
        const networkPromise = fetch(APP_SHELL_URL, { cache: 'no-cache' })
          .then(async (res) => {
            if (res && res.ok) {
              const clean = await toCleanResponse(res);
              cache.put(APP_SHELL_URL, clean.clone());
              cache.put('./index.html', clean.clone());
              return clean;
            }
            return null;
          })
          .catch(() => null);

        if (!cachedShell) {
          const net = await networkPromise;
          if (net) return net;
          return new Response('Offline — please connect once to cache Tide ERP.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        }

        // Race network (1.8s cap) against instant cached fallback when offline or slow
        const timeoutPromise = new Promise(resolve => setTimeout(() => resolve(null), 1800));
        const fresh = await Promise.race([networkPromise, timeoutPromise]);
        return fresh || cachedShell;
      })
    );
    return;
  }

  // 2b. Manifest — network-first so desktop browsers always see latest PWA install metadata
  if (url.pathname.endsWith('.webmanifest')) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        try {
          const netRes = await fetch(event.request, { cache: 'no-cache' });
          if (netRes && netRes.ok) {
            const clean = await toCleanResponse(netRes);
            cache.put(event.request, clean.clone());
            return clean;
          }
        } catch {}
        const cached = await cache.match(event.request, { ignoreSearch: true });
        return cached ? toCleanResponse(cached) : new Response('{}', { status: 503, headers: { 'Content-Type': 'application/manifest+json' } });
      })
    );
    return;
  }

  // 3. Versioned & static local assets — cache-first (0ms offline & online!)
  if (url.searchParams.has('v') || /\.(css|js|svg|png|jpg|jpeg|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const exact = await cache.match(event.request);
        if (exact) return toCleanResponse(exact);
        try {
          const res = await fetch(event.request);
          if (res && res.ok) {
            const clean = await toCleanResponse(res);
            cache.put(event.request, clean.clone());
            return clean;
          }
          return res;
        } catch {
          const fallback = await cache.match(event.request, { ignoreSearch: true });
          if (fallback) return toCleanResponse(fallback);
          return new Response('', { status: 504 });
        }
      })
    );
    return;
  }
});
