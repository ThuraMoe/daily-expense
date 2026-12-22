/*
 * Minimal service worker so Android can install Daily Expense on the home screen.
 * It does not cache anything: every request goes to the network as usual
 * (the app has no offline mode on purpose).
 */
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Pass-through fetch handler (no respondWith, so the browser handles it normally).
self.addEventListener("fetch", () => {});
