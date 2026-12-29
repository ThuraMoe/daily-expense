/*
 * Service worker for Daily Expense.
 *
 * - Lets Android install the app on the home screen.
 * - Keeps a copy of the app's own files (page, scripts, styles, icons, font) so the
 *   app still opens without internet and can show its "No internet" screen.
 *
 * It never stores expense or income data: Firebase requests are not touched.
 * The page is always fetched fresh when online, so a new version shows at once.
 * A page sent back in place of a missing script is never saved as that script.
 */
// v3: a new name, so every device drops the old saved copy once (it could hold a page saved
// in place of a script after an update, which showed a blank white page).
const CACHE = "daily-expense-app-v3";

/**
 * Is this a real app file and not the HTML page by mistake? When a file is missing the
 * host may answer with the page itself; that must never be saved as a script or style.
 */
function isRealFile(url, res) {
  if (!res || !res.ok) return false;
  const type = (res.headers.get("content-type") || "").toLowerCase();
  const path = new URL(url, self.location.origin).pathname;
  return path === "/" || !type.includes("text/html");
}

/**
 * Saves the page and the scripts, styles and icons it links to, so the app can open
 * offline right after the first visit (not only after the second).
 */
async function saveAppFiles() {
  const cache = await caches.open(CACHE);
  const res = await fetch("/", { cache: "no-cache" });
  if (!res.ok) return;
  const html = await res.clone().text();
  await cache.put("/", res);
  const files = new Set(["/manifest.webmanifest", "/icon-192.png", "/icon.svg", "/favicon.ico"]);
  for (const m of html.matchAll(/(?:src|href)="(\/[^"]+)"/g)) files.add(m[1]);
  await Promise.all(
    [...files].map((f) =>
      fetch(f)
        .then((r) => (isRealFile(f, r) ? cache.put(f, r) : undefined))
        .catch(() => undefined),
    ),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(saveAppFiles().catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// The page sends the app files it loaded before this worker was in charge
// (first visit), so those are saved for offline use too. Old versions' files are removed.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "save-files" || !Array.isArray(data.files)) return;
  const files = data.files.filter((f) => typeof f === "string" && f.startsWith(self.location.origin + "/assets/"));
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(
        files.map((f) =>
          cache.match(f, { ignoreVary: true }).then(
            (hit) =>
              hit ||
              fetch(f)
                .then((r) => (isRealFile(f, r) ? cache.put(f, r) : undefined))
                .catch(() => undefined),
          ),
        ),
      )
        // Remove app files from older versions that this page no longer uses.
        .then(() => cache.keys())
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => new URL(k.url).pathname.startsWith("/assets/") && !files.includes(k.url))
              .map((k) => cache.delete(k)),
          ),
        ),
    ),
  );
});

const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // The page itself: network first, saved copy when offline.
  if (req.mode === "navigate" && sameOrigin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("/", copy));
          }
          return res;
        })
        .catch(() => caches.match("/", { ignoreVary: true }).then((r) => r || Response.error())),
    );
    return;
  }

  // App files (hashed scripts and styles, icons) and the Onest font: saved copy first.
  const isAppFile = sameOrigin && (url.pathname.startsWith("/assets/") || /\.(png|svg|ico|webmanifest)$/.test(url.pathname));
  if (isAppFile || FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(req, { ignoreVary: true }).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (isRealFile(req.url, res)) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
  // Everything else (Firebase, Google sign-in) goes to the network as usual.
});
