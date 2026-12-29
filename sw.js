/*
 * M'yam — service worker (PWA).
 * Met en cache l'application (pages, styles, scripts, images) pour permettre
 * la consultation hors ligne, et affiche offline.html si une page n'est pas
 * disponible. Les requêtes vers Supabase ne sont jamais mises en cache.
 *
 * Pense à changer VERSION à chaque modification du site pour renouveler le cache.
 */
const VERSION = '1.3.0';
const CACHE_PREFIX = 'myam-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-${VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-${VERSION}`;
const FONTS_CACHE = `${CACHE_PREFIX}fonts-${VERSION}`;

const CORE_PATHS = [
  './',
  './index.html',
  './enquete.html',
  './fonctionnalites.html',
  './comment-ca-marche.html',
  './a-propos.html',
  './contact.html',
  './confidentialite.html',
  './offline.html',
  "./m'yam app/index.html",
  "./m'yam app/accueil.html",
  "./m'yam app/connexion.html",
  "./m'yam app/fil.html",
  "./m'yam app/explorer.html",
  "./m'yam app/recette.html",
  "./m'yam app/publier.html",
  "./m'yam app/profil.html",
  "./m'yam app/parametres.html",
  "./m'yam app/regles.html",
  "./m'yam app/centres-interet.html",
  "./m'yam app/css/splash.css",
  "./m'yam app/css/shell.css",
  "./m'yam app/css/home.css",
  "./m'yam app/css/account.css",
  "./m'yam app/css/feed.css",
  "./m'yam app/css/explorer.css",
  "./m'yam app/css/recipe.css",
  "./m'yam app/css/publish.css",
  "./m'yam app/css/profile.css",
  "./m'yam app/css/settings.css",
  "./m'yam app/css/onboarding.css",
  "./m'yam app/css/interests.css",
  "./m'yam app/js/app.js",
  "./m'yam app/js/backend.js",
  "./m'yam app/js/data.js",
  "./m'yam app/js/home.js",
  "./m'yam app/js/auth.js",
  "./m'yam app/js/feed.js",
  "./m'yam app/js/explorer.js",
  "./m'yam app/js/recipe.js",
  "./m'yam app/js/publish.js",
  "./m'yam app/js/profile.js",
  "./m'yam app/js/settings.js",
  "./m'yam app/js/onboarding.js",
  "./m'yam app/js/interests.js",
  "./m'yam app/assets/images/hero.jpg",
  "./m'yam app/assets/images/ndole.jpg",
  "./m'yam app/assets/images/plantain.jpg",
  "./m'yam app/assets/images/eru.jpg",
  './manifest.webmanifest',
  './css/style.css',
  './css/pages.css',
  './css/pwa.css',
  './js/config.js',
  './js/equipe.js',
  './js/i18n.js',
  './js/main.js',
  './js/pages.js',
  './js/pwa.js',
  './assets/favicon.png',
  './assets/favicon-512.png',
  './assets/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/maskable-512.png',
  './assets/logo officiel .jpeg',
  './assets/photo de groupe.jpg',
  './assets/Koki & Taro & Djino - Cameroonian dish @og_moesha.jpg',
  './assets/Fufu and soup.jpg',
  './assets/download.jpg',
  './assets/download (1).jpg',
  './assets/download (2).jpg',
  './assets/download (3).jpg',
  './assets/Best Food ever🥹❤️🇨🇲.jpg',
  './assets/AFROVITALITYEATS  – AFROVITALITYEATS.jpg'
];

const CORE_URLS = CORE_PATHS.map((path) => new URL(path, self.location.href).href);
const CORE_SET = new Set(CORE_URLS);
const SHELL_OFFLINE_URL = new URL('./offline.html', self.location.href).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(CORE_URLS.map((url) => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, RUNTIME_CACHE, FONTS_CACHE]);
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && !keep.has(key))
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data === 'SKIP_WAITING' || (data && data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
  }
});

const isCacheable = (response, allowOpaque = false) =>
  Boolean(response) && (response.ok || (allowOpaque && response.type === 'opaque'));

async function matchCachedPage(request) {
  const runtime = await caches.open(RUNTIME_CACHE);
  const fromRuntime = await runtime.match(request, { ignoreSearch: true });
  if (fromRuntime) return fromRuntime;
  const shell = await caches.open(SHELL_CACHE);
  return (await shell.match(request, { ignoreSearch: true })) || undefined;
}

async function handleNavigation(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const url = new URL(request.url);
      if (url.origin === self.location.origin) {
        const cache = await caches.open(RUNTIME_CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    }
    const fallback = await matchCachedPage(request);
    return fallback || response;
  } catch (_) {
    const fallback = await matchCachedPage(request);
    if (fallback) return fallback;
    const offline = await caches.match(SHELL_OFFLINE_URL);
    return offline || Response.error();
  }
}

async function handleAsset(event, request, url) {
  const cacheName = CORE_SET.has(url.href) ? SHELL_CACHE : RUNTIME_CACHE;
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then(async (response) => {
      if (isCacheable(response) && response.type !== 'opaque') {
        await cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    event.waitUntil(network);
    return cached;
  }

  const fresh = await network;
  if (fresh) return fresh;

  const fallback = await caches.match(request);
  return fallback || Response.error();
}

async function staleWhileRevalidate(event, request, cacheName, allowOpaque = false) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then(async (response) => {
      if (isCacheable(response, allowOpaque)) {
        await cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    event.waitUntil(network);
    return cached;
  }

  const fresh = await network;
  return fresh || Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (_) {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  // Les formulaires et données Supabase restent toujours en direct.
  if (url.hostname.endsWith('.supabase.co')) return;
  if (request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(handleAsset(event, request, url));
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(event, request, FONTS_CACHE, true));
    return;
  }

  if (url.hostname === 'cdn.jsdelivr.net') {
    event.respondWith(staleWhileRevalidate(event, request, RUNTIME_CACHE, false));
  }
});
