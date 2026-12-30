// The packaging script refreshes this revision whenever a game file changes.
const REVISION = '6e663c0f86f17a45';
const PREFIX = 'muchineko-' + self.registration.scope + '-';
const CACHE = PREFIX + REVISION;
const FILES = [
  "art/apartments.webp",
  "art/clouds.webp",
  "art/neko-heavy.webp",
  "art/neko-jump-heavy.webp",
  "art/neko-jump-light.webp",
  "art/neko-jump-round.webp",
  "art/neko-light.webp",
  "art/neko-rest.webp",
  "art/neko-round.webp",
  "art/neko-slide.webp",
  "art/shops.webp",
  "art/skyline.webp",
  "atmosphere.js",
  "audio/Distant-City.mp3",
  "audio/Last-Light.mp3",
  "city.js",
  "flair.js",
  "fonts/SpaceGrotesk-OFL.txt",
  "fonts/SpaceGrotesk.woff2",
  "fonts/ZenMaru-OFL.txt",
  "fonts/ZenMaru.woff2",
  "foyer.js",
  "frames.js",
  "game.js",
  "glass.js",
  "icons/180.png",
  "icons/192.png",
  "icons/512.png",
  "icons/maskable.png",
  "index.html",
  "ink.js",
  "lines.js",
  "main.js",
  "manifest.webmanifest",
  "mascot.js",
  "mix.js",
  "palette.js",
  "passage.js",
  "play.html",
  "poles.js",
  "scene.js",
  "settings.js",
  "sky.js",
  "sound.js",
  "sprites.js",
  "style.css",
  "sun.js",
  "town.js",
  "treats.js",
  "water.js"
];

self.addEventListener('install', event => {
  // A first install may reuse the files the open tab just downloaded.
  // For updates, revalidate against the server before switching revisions.
  const policy=self.registration.active?'no-cache':'default';
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(path =>
    new Request(new URL(path,self.registration.scope), {cache: policy})
  ))));
});

self.addEventListener('message', event => {
  if (event.data === 'muchineko:activate') event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const url = new URL(request.url);
  const file = url.pathname.slice(new URL(self.registration.scope).pathname.length) || 'index.html';
  if (!FILES.includes(file)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(new URL(file,self.registration.scope))) || fetch(request);
  })());
});
