/* Gymbuddy service worker: offline start for the web/PWA build.
 * - navigations: network first, cached index.html as offline fallback
 * - hashed bundles/assets: cache first (file names change on every build)
 * - other origins (Supabase, Open Food Facts) are never cached */
const CACHE = 'gymbuddy-v3';
// "/" normally, "/Gymolingo/" when hosted in a sub-folder (GitHub Pages)
const BASE = new URL(self.registration.scope).pathname;
const SHELL = [BASE, `${BASE}manifest.webmanifest`, `${BASE}icons/gymbuddy-192.png`];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((c) => c.put(BASE, copy));
          return res;
        })
        .catch(() => caches.match(BASE)),
    );
    return;
  }

  // mediapipe/: versioned folder with the pose models, cached for offline use
  if (['_expo/', 'assets/', 'icons/', 'mediapipe/'].some((p) => url.pathname.startsWith(BASE + p))) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ??
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});
