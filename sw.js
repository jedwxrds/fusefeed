// Precache everything so the app works offline after the first load. Bump VERSION when files change.
const VERSION = 'fusefeed-v13';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'logic.js', 'fx.js', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'lessons/units.json', 'lessons/skillcheck.json', 'lessons/u0-basics.json',
  'lessons/u1-fusion-intro.json', 'lessons/u2-merge.json', 'lessons/u3-keyframes.json',
  'lessons/u4-text.json', 'lessons/u5-masks.json', 'lessons/u6-glow.json', 'lessons/u7-motion.json',
  'lessons/u8-tracking.json', 'lessons/u9-expressions.json', 'lessons/u10-particles-3d.json', 'lessons/u11-macros.json',
  'lessons/a1-alpha.json', 'lessons/a2-displace.json', 'lessons/a3-speed.json', 'lessons/a4-magic-mask.json',
  'lessons/a5-green-screen.json', 'lessons/a6-screens.json', 'lessons/a7-expressions.json',
  'lessons/a8-titles.json', 'lessons/a9-lit-3d.json', 'lessons/a10-camera-track.json'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit ?? fetch(e.request)));
});
