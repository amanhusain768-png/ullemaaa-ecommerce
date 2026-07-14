/* ULLEMAAA Service Worker v5.0
   v5: FIX — products.js / site-config.js / duo-data.js are DATA files, not
       code. They used to match the generic ".js" cache-first rule below,
       which meant that once this SW was installed, edited products.js
       uploads were NEVER re-fetched from the server — the same cached
       copy was served forever, no matter how many times you redeployed.
       That was the cause of "old products still show after upload".
       Fix: data files are now matched by exact filename and always
       fetched fresh from the network (never cached, never precached).
       Bumping the CACHE name below also forces every existing visitor's
       browser to throw away its old cached products.js immediately.   */
const CACHE = 'ull-v6';

// Files that are DATA, not code — must always come from the network.
const DATA_FILES = ['/products.js', '/site-config.js', '/duo-data.js'];

const PRECACHE = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/home.js',
  '/logo.webp',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // Skip cross-origin and non-GET
  if (url.origin !== location.origin) return;
  if (e.request.method !== 'GET') return;

  // ── DATA files (products.js, site-config.js, duo-data.js): ─────
  // NEVER cache these. Always go to the network so an uploaded/
  // deployed change is visible on the very next page load. This
  // must be checked BEFORE the generic ".js" rule below, since these
  // files also end in .js and would otherwise match cache-first.
  if (DATA_FILES.indexOf(url.pathname) !== -1) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).catch(() => caches.match(e.request))
    );
    return;
  }

  // ── CSS / JS / fonts: stale-while-revalidate ────────────────────
  // Serve cached copy instantly, refresh cache in background so the
  // next reload gets the new version without slowing this one down.
  if (/\.(css|js|woff2)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(e.request).then(cached => {
        const fetchPromise = fetch(e.request).then(resp => {
          if (resp.ok) caches.open(CACHE).then(c => c.put(e.request, resp.clone()));
          return resp;
        }).catch(() => cached);
        return cached || fetchPromise;
      })
    );
    return;
  }

  // ── Images: network-first ───────────────────────────────────────
  // Always fetch fresh so newly-deployed product images appear on
  // any normal page refresh. Falls back to cache when offline.
  if (/\.(png|jpg|jpeg|webp|svg|ico)$/.test(url.pathname)) {
    e.respondWith(
      fetch(e.request)
        .then(resp => {
          if (resp.ok) {
            const clone = resp.clone();
            caches.open(CACHE).then(c => c.put(e.request, clone));
          }
          return resp;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  // ── HTML pages: network-first ───────────────────────────────────
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).catch(() => caches.match(e.request))
    );
  }
});
