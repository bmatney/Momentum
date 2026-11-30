// Generated from the complete web build. Updates activate only after existing clients close.
const CACHE = 'momentum-play-ae77e115bf78c747';
const PREFIX = 'momentum-play-';
const ASSETS = ["assets/index-CRCRmuQv.js","assets/index-DB7fNL-F.css","assets/logo-C0j1pV17.webp","assets/web-BEtCT7P5.js","assets/web-CYXkpsgs.js","assets/web-D42RDm5P.js","assets/web-DryB1SxA.js","assets/web-DsrslOIh.js","fonts/BarlowCondensed-Bold.woff2","fonts/OFL.txt","fonts/SOURCE.md","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","index.html","manifest.webmanifest"];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' })))));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const key = event.request.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : event.request;
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(key)) || fetch(event.request)));
});
