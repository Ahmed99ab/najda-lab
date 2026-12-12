const CACHE = "najda-qa-shell-v14";
const SHELL = ["./", "./index.html", "./replay.js", "./visual-lab.js", "./card-studio.js", "./manifest.webmanifest", "./icons/pwa.svg"];
const NETWORK_FIRST = new Set(["visual-lab.js", "card-studio.js", "report.json", "index.html", "studio.css", "data.js", "app.js", "studio.js", "devicelab.js", "growth.js", "growth-ui.js", "pilot-data.js", "growth.css", "assistant.js", "sim.js", "sim-ui.js", "sim-report.json", "tg.js", "tg.css", "feed.json", "evidence.json", "hub-demo.js", "hub-core.js", "hub-ui.js", "hub.css", "adopt-match.js", "catattrs.js"]);
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const name = new URL(event.request.url).pathname.split("/").pop();
  const network = NETWORK_FIRST.has(name) || name === "" || name === "manifest.webmanifest";
  event.respondWith((network ? fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request)) : caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
    }
    return response;
  }))).catch(() => caches.match("./index.html")));
});
