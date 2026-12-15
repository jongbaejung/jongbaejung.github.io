const CACHE_NAME = "jjb-hub-v1215travel_live4";
const PRECACHE = [
  "./",
  "./index.html",
  "./scorebook.html",
  "./travel.html",
  "./putting-sensor-test.html",
  "./putting-camera-test.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.includes("supabase.co")) return;

  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            const cleanUrl = new URL(req.url);
            cleanUrl.search = "";
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(req, copy.clone());
              cache.put(cleanUrl.toString(), copy);
            });
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((hit) => hit || caches.match(req, { ignoreSearch: true }))
        )
    );
  }
});
