// Сүлжээгүй үед апп болон өмнө үзсэн газрын зургийг нээнэ.
const SHELL = "usmap-shell-5", TILES = "usmap-tiles-1", MAX_TILES = 1500;
const FILES = ["./", "config.js", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.hostname === "tile.openstreetmap.org" || u.hostname === "server.arcgisonline.com") e.respondWith(tile(e.request));
  else if (u.origin === location.origin) e.respondWith(shell(e.request));
});

async function shell(req) {
  const c = await caches.open(SHELL);
  const old = await c.match(req.mode === "navigate" ? "./" : req, { ignoreSearch: true });
  const net = fetch(req).then(r => {
    if (r.ok) c.put(req.mode === "navigate" ? "./" : req, r.clone());
    return r;
  });
  if (!old) return net;
  // Сүлжээ удаан бол 3 секундийн дараа хадгалсныг нээнэ
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(() => ok(old), 3000))]);
}

async function tile(req) {
  const c = await caches.open(TILES), old = await c.match(req);
  if (old) return old;
  const r = await fetch(req);
  if (r.ok) {
    await c.put(req, r.clone());
    if (Math.random() < 0.02) {
      const k = await c.keys();
      await Promise.all(k.slice(0, Math.max(0, k.length - MAX_TILES)).map(x => c.delete(x)));
    }
  }
  return r;
}
