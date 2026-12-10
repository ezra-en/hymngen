/*
 * HymnGen service worker.
 *
 * The placeholders below are replaced by scripts/static-export.mjs after the
 * static build, with the full list of hashed assets and a content hash. That
 * makes the first visit cache the whole app (including the lazily imported
 * PptxGenJS chunk) so exports and hymn lookup work with no network.
 */
const VERSION = '__HYMN_BUILD_VERSION__';
const PRECACHE = /* __HYMN_PRECACHE__ */ [];

const CACHE = `hymngen-${VERSION}`;

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(PRECACHE))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
			)
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	// Navigations: network first so a deploy is picked up, cached shell offline.
	if (request.mode === 'navigate') {
		event.respondWith(
			fetch(request)
				.then((response) => {
					if (response.ok) {
						const copy = response.clone();
						caches.open(CACHE).then((cache) => cache.put('/', copy));
					}
					return response;
				})
				.catch(() => caches.match('/'))
		);
		return;
	}

	// Hashed assets are immutable: cache first, then fill the cache.
	event.respondWith(
		caches.match(request).then((cached) => {
			if (cached) return cached;

			return fetch(request).then((response) => {
				if (response.ok) {
					const copy = response.clone();
					caches.open(CACHE).then((cache) => cache.put(request, copy));
				}
				return response;
			});
		})
	);
});
