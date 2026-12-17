// The service worker, served at /sw.js (v1.0).
// Why a route and not public/sw.js: the version below changes with every deploy, so the browser sees a
// new file, installs it and drops the old caches. It is built once at deploy time (force-static).
//
// What it does, on purpose very little:
//  - pages: always the network (so you never get an old app); offline shows a small "you are offline" page
//  - /_next/static/*: cached forever (file names change when the code changes)
//  - /images/* and /icons/*: shown from cache while a fresh copy loads
//  - /api/*: never touched
export const dynamic = "force-static";

const VERSION = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || "dev";

const SW = `
var VERSION = "__VERSION__";
var STATIC = "verity-static-" + VERSION;
var MEDIA = "verity-media-" + VERSION;
var OFFLINE = [
  '<!doctype html><html lang="en"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<title>Offline - Verity Chat</title>',
  '<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#ffd21f;color:#1a1a1a;text-align:center;padding:24px}main{max-width:22rem}h1{font-size:1.5rem;margin:0 0 .5rem}p{margin:.25rem 0 1.25rem;line-height:1.5}button{font:inherit;font-weight:600;border:0;border-radius:999px;background:#1a1a1a;color:#fff;padding:.75rem 1.5rem;min-height:44px}</style>',
  '</head><body><main><h1>You are offline</h1>',
  '<p>Verity needs the internet to answer. Your chats and memories are safe on this device. Reconnect and try again.</p>',
  '<button onclick="location.reload()">Try again</button></main></body></html>'
].join("");

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (k) { return k.indexOf("verity-") === 0 && k !== STATIC && k !== MEDIA; })
            .map(function (k) { return caches.delete(k); })
        );
      })
      .then(function () { return self.clients.claim(); })
  );
});

function cacheFirst(req, name) {
  return caches.open(name).then(function (cache) {
    return cache.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res.ok && res.type === "basic") cache.put(req, res.clone());
        return res;
      });
    });
  });
}

function staleWhileRevalidate(req, name) {
  return caches.open(name).then(function (cache) {
    return cache.match(req).then(function (hit) {
      var fresh = fetch(req)
        .then(function (res) {
          if (res.ok && res.type === "basic") cache.put(req, res.clone());
          return res;
        })
        .catch(function () { return hit || Response.error(); });
      return hit || fresh;
    });
  });
}

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var path = url.pathname;
  if (path.indexOf("/api/") === 0 || path === "/sw.js") return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(function () {
        return new Response(OFFLINE, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
      })
    );
    return;
  }
  if (path.indexOf("/_next/static/") === 0) {
    event.respondWith(cacheFirst(req, STATIC));
    return;
  }
  if (path.indexOf("/images/") === 0 || path.indexOf("/icons/") === 0) {
    event.respondWith(staleWhileRevalidate(req, MEDIA));
    return;
  }
});
`;

export function GET() {
  return new Response(SW.replace("__VERSION__", VERSION), {
    headers: {
      "content-type": "application/javascript; charset=utf-8",
      "cache-control": "no-cache, no-store, must-revalidate",
      "service-worker-allowed": "/",
    },
  });
}
