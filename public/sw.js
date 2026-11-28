/* MathHub service worker — offline play for installed tablets.
 *
 *  - Pages:            network-first, fall back to the cached copy / app shell.
 *  - /_next/static, icons, fonts: cache-first (content-hashed, immutable).
 *  - /api/images/*:    cache-first (immutable ids).
 *  - Read-only APIs kids need to keep playing (profiles, custom tests,
 *    settings): network-first with cached fallback.
 *  - Everything else under /api (writes, grown-ups data) is never cached.
 */
const VERSION = "mathub-v3";
const STATIC = `${VERSION}-static`;
const PAGES = `${VERSION}-pages`;
const DATA = `${VERSION}-data`;
const SHELL = ["/", "/play", "/write", "/tests", "/me", "/profiles", "/manifest.webmanifest", "/favicon.svg", "/icons/icon-192.png"];
const OFFLINE_API = [/^\/api\/profiles$/, /^\/api\/custom-tests(\/[^/]+)?$/, /^\/api\/test-settings(\/[^/]+)?$/, /^\/api\/tracing\/letters$/, /^\/api\/writing\/(today|pages\/[^/]+)$/];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const cacheFirst = async (req, name) => {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(name)).put(req, res.clone());
  return res;
};

const networkFirst = async (req, name, fallback) => {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(name)).put(req, res.clone());
    return res;
  } catch (e) {
    const hit = (await caches.match(req, { ignoreSearch: name === PAGES })) || (fallback && (await caches.match(fallback)));
    if (hit) return hit;
    throw e;
  }
};

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) {
    if (url.hostname.endsWith("gstatic.com") || url.hostname.endsWith("googleapis.com")) event.respondWith(cacheFirst(req, STATIC));
    return;
  }
  const p = url.pathname;
  if (p.startsWith("/_next/static/") || p.startsWith("/icons/") || p === "/favicon.svg" || p.startsWith("/_next/image")) {
    event.respondWith(cacheFirst(req, STATIC));
  } else if (p.startsWith("/api/images/")) {
    event.respondWith(cacheFirst(req, DATA));
  } else if (p.startsWith("/api/")) {
    if (OFFLINE_API.some((r) => r.test(p))) event.respondWith(networkFirst(req, DATA));
  } else if (req.mode === "navigate") {
    // Every route renders the same client shell, so "/" is a safe offline fallback.
    event.respondWith(networkFirst(req, PAGES, "/"));
  }
});
