/* Service Worker: legt die App-Dateien beim ersten Besuch im Cache,
   damit die App offline läuft. Läuft nur über http(s), also mit python3 -m http.server oder auf Vercel.
   Bei Änderungen an Dateien CACHE_VERSION erhöhen. */
const CACHE_VERSION = 'pubsec-fitness-v2';

const ASSETS = [
    '/',
    '/404.html',
    '/legal/impressum.html',
    '/legal/datenschutz.html',
    '/legal/agb.html',
    '/manifest.webmanifest',
    '/css/style.css',
    '/fonts/fonts.css',
    '/fonts/sf-pro/sf-pro-display_regular.woff2',
    '/fonts/sf-pro/sf-pro-display_medium.woff2',
    '/fonts/sf-pro/sf-pro-display_semibold.woff2',
    '/fonts/sf-pro/sf-pro-display_bold.woff2',
    '/fonts/sf-pro/sf-pro-text_light.woff',
    '/fonts/sf-pro/sf-pro-text_regular.woff2',
    '/fonts/sf-pro/sf-pro-text_semibold.woff2',
    '/js/main.js',
    '/js/components.js',
    '/js/programs.js',
    '/images/hero/zhu-yuan.webp',
    '/images/icons/favicon.ico',
    '/images/icons/favicon-32x32.png',
    '/images/icons/apple-touch-icon.png',
    '/images/exercises/klimmzuege.webp',
    '/images/exercises/dips.webp',
    '/images/exercises/inverted-rows.webp',
    '/images/exercises/liegestuetze.webp',
    '/images/exercises/beinheben-im-hang.webp',
    '/images/exercises/leg-hold.webp',
    '/images/exercises/knee-to-chest.webp',
    '/images/exercises/plank.webp',
    '/images/exercises/roll-ups.webp',
    '/images/exercises/plank-to-press-up.webp',
    '/images/exercises/scissors.webp',
    '/images/exercises/leg-raises.webp',
    '/images/exercises/pause-1.webp',
    '/images/exercises/pause-2.webp',
    '/images/exercises/pause-3.webp'
];

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE_VERSION).then((cache) => cache.addAll(ASSETS)));
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

/* Netzwerk zuerst, Cache als Rückfall. So sind Änderungen beim lokalen Entwickeln
   sofort sichtbar, und die App läuft trotzdem offline. */
self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

    event.respondWith(
        fetch(req)
            .then((res) => {
                if (res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
                }
                return res;
            })
            .catch(() => caches.match(req).then((cached) => cached || (req.mode === 'navigate' ? caches.match('/404.html') : undefined)))
    );
});
