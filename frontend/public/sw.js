const CACHE = "buggy-race-v1";
const SHELL = ["/", "/index.html", "/manifest.json", "/icon-192.png", "/icon-512.png"];
const MEDIA_BASE = "https://customer-assets-lqy194kg.emergentagent.net/job_stroller-prix--4i2kw22b/artifacts/";
const MEDIA = [
  "8f62f7c1411bbb30_Redline_Torque.mp3",
  "f1c8df968351369f_asphalt_teeth.mp3",
  "754f5a10016d40c0_01_partenza-ezgif.com-optimize.gif",
  "7b2f491b0c2c9214_01_arrivo-ezgif.com-optimize.gif",
  "ed03a92f828f948d_02_partenza-ezgif.com-optimize.gif",
  "d63b92d21ea691ae_02_arrivo-ezgif.com-optimize.gif",
  "382c27ddd73a7740_03_partenza-ezgif.com-optimize.gif",
  "0cdd7be0f5903107_03_arrivo-ezgif.com-optimize.gif",
].map((f) => MEDIA_BASE + f);

const FONTS = "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Chivo:ital,wght@0,700;0,900;1,900&family=IBM+Plex+Mono:wght@500;700&display=swap";
const warmFonts = (c) =>
  fetch(FONTS)
    .then((r) => c.put(FONTS, r.clone()).then(() => r.text()))
    .then((css) => Promise.all((css.match(/https:[^)]+\.woff2/g) || []).map((u) => c.add(u).catch(() => {}))))
    .catch(() => {});

// cache bundled JS/CSS listed by the build plus game media; failures are non-fatal
const warm = (c) =>
  fetch("/asset-manifest.json")
    .then((r) => r.json())
    .then((m) => Object.values(m.files || {}).filter((f) => !f.endsWith(".map")))
    .catch(() => [])
    .then((files) => Promise.all([warmFonts(c), ...[...files, ...MEDIA].map((u) => c.add(u).catch(() => {}))]));

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).then(() => warm(c))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const put = (req, res) => {
  if (res && (res.ok || res.type === "opaque") && res.status !== 206) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.headers.has("range")) {
    e.respondWith(caches.match(req.url).then((hit) => hit || fetch(req)));
    return;
  }
  const url = new URL(req.url);
  if (url.pathname.startsWith("/api") || !url.protocol.startsWith("http")) return;

  // pages: network first so new versions arrive, cached shell when offline
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((res) => put("/index.html", res)).catch(() => caches.match("/index.html"))
    );
    return;
  }

  // static files, fonts, GIF and music: cache first, network fallback
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => put(req, res)))
  );
});
