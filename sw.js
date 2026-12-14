// Offline support: precache the whole app, serve from cache, refresh in the background.
// deploy.sh replaces the BUILD stamp with a content hash so every deploy gets a fresh cache.
const BUILD = "dev";
const CACHE = `biathlon-fit-${BUILD}`;
const ASSETS = [
  "./", "licences.html", "print-services.html", "css/app.css", "manifest.webmanifest",
  "js/app.js", "js/builder.js", "js/config.js", "js/definitions.js", "js/disclaimer.js", "js/model.js", "js/parts.js", "js/store.js",
  "icons/icon.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  "img/fig1-standing-front.svg", "img/fig2a-side-arm-bent.svg", "img/fig2b-shoulder-pocket.svg",
  "img/fig3-hand.svg", "img/fig4-head.svg", "img/fig5-prone.svg", "img/fig6-standing.svg", "img/fig7-rifle.svg",
  "img/stock/stock-side.png", "img/stock/stock-palm.png", "img/stock/stock-handrise.png", "img/stock/stock-grip.png",
  "img/stock/stock-cheek.png", "img/stock/stock-lop.png", "img/stock/stock-handstop.png", "img/stock/stock-harness.png",
  "schema/biathlon-stock-fit.v1.schema.json", "samples/default-180cm-left.json",
];

self.addEventListener("install", (e) => {
  // Not cache.addAll: some servers (Tailscale serve) redirect index.html to ./, and a
  // redirected response cannot answer a navigation. Store a clean copy of each response.
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map(async (a) => {
    const res = await fetch(new Request(a, { cache: "reload" }));
    if (!res.ok) throw new Error(`precache ${a}: ${res.status}`);
    await c.put(a, await unredirect(res));
  }))).then(() => self.skipWaiting()));
});

async function unredirect(res) {
  return res.redirected ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers }) : res;
}

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("biathlon-fit-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // A navigation to another page of the app (licences.html, print-services.html) gets that page; anything else the app shell.
    const page = new URL(req.url).pathname.split("/").pop();
    const key = req.mode !== "navigate" ? req : page && page !== "index.html" && ASSETS.includes(page) ? page : "./";
    const hit = await cache.match(key, { ignoreSearch: true });
    const net = fetch(req).then(async (res) => {
      if (res.ok && req.mode !== "navigate" && !res.redirected) await cache.put(req, res.clone());
      return res.redirected ? unredirect(res) : res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) ?? (await cache.match("./")) ?? new Response("Offline", { status: 503 });
  })());
});
