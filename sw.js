const CACHE = 'dose-calc-v4';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-180.png'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE)
            .then((cache) => cache.addAll(ASSETS))
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const isPage = request.mode === 'navigate' || request.destination === 'document';

    if (isPage) {
        // A page load goes to the network first, so a new upload shows up on the next
        // launch while online, and falls back to the saved copy when there is no network.
        event.respondWith(
            fetch(request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
                    return response;
                })
                .catch(() =>
                    caches
                        .match(request, { ignoreSearch: true })
                        .then((hit) => hit || caches.match('./index.html', { ignoreSearch: true })),
                ),
        );
        return;
    }

    event.respondWith(
        caches.match(request, { ignoreSearch: true }).then(
            (hit) =>
                hit ||
                fetch(request).then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
                    return response;
                }),
        ),
    );
});
