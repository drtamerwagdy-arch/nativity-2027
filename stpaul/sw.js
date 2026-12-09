// St. Paul Booklet: keeps the booklet on the phone so it opens without internet.
// Scope is /stpaul/ only (registered with that scope), so nothing else on thewonderworker.ca is touched.
// Made by build_web.py; 02219fb873 changes whenever the booklet or a picture changes, so phones take the new copy.
const CACHE = 'stpaul-02219fb873';
const FILES = ["/stpaul/", "/stpaul/icon.jpg", "/stpaul/logo.png", "/stpaul/map-all.jpg", "/stpaul/map-j1.jpg", "/stpaul/map-j2.jpg", "/stpaul/map-j3.jpg", "/stpaul/map-j4.jpg", "/stpaul/map-letters.jpg", "/stpaul/mate-barnabas.jpg", "/stpaul/mate-luke.jpg", "/stpaul/mate-mark.jpg", "/stpaul/mate-silas.jpg", "/stpaul/mate-timothy.jpg", "/stpaul/peter-paul.jpg", "/stpaul/photo-antioch.jpg", "/stpaul/photo-athens.jpg", "/stpaul/photo-caesarea.jpg", "/stpaul/photo-corinth.jpg", "/stpaul/photo-crete.jpg", "/stpaul/photo-cyprus.jpg", "/stpaul/photo-damascus.jpg", "/stpaul/photo-ephesus.jpg", "/stpaul/photo-jerusalem.jpg", "/stpaul/photo-konya.jpg", "/stpaul/photo-malta.jpg", "/stpaul/photo-papyrus.jpg", "/stpaul/photo-philippi.jpg", "/stpaul/photo-pisidia.jpg", "/stpaul/photo-rome.jpg", "/stpaul/photo-tarsus.jpg", "/stpaul/photo-thessaloniki.jpg", "/stpaul/pope-tawadros.png", "/stpaul/qr.svg", "/stpaul/icon-180.png", "/stpaul/icon-192.png", "/stpaul/icon-512.png", "/stpaul/icon-512-maskable.png"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));      // 7 Dec 2026: fetch each file fresh from the website, never from the phone's old saved copy (an updated map kept its old picture)
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('stpaul-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // The page itself: try the internet first (so a new version shows), the kept copy when offline.
  if (req.mode === 'navigate' && url.origin === location.origin) {
    e.respondWith(fetch(new Request(req.url, { cache: 'no-cache' })).then(r => {      // 8 Dec 2026: always ask the website whether the page changed (never a stale browser copy)
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put('/stpaul/', copy)); }
      return r;
    }).catch(() => caches.match('/stpaul/')));
    return;
  }
  // Pictures of the booklet: the kept copy first.
  if (url.pathname === '/stpaul/version.json') return;      // 8 Dec 2026: the update check always goes to the website
  if (url.origin === location.origin && url.pathname.startsWith('/stpaul/')) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)));
    return;
  }
  // The booklet's fonts (Google Fonts): kept after the first time, refreshed in the background.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
  }
});
