/**
 * Add-to-home-screen helpers.
 *
 * Chrome on Android fires "beforeinstallprompt" when the app can be installed.
 * We keep that event so the Me page can show the install prompt on a tap.
 */

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();

/** Tells subscribers that install availability changed. */
function notify() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

/**
 * isInstalled
 *
 * @returns {boolean} True when the app is running from the home screen (standalone).
 */
export function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * canInstall
 *
 * @returns {boolean} True when the browser offered an install prompt we can show.
 */
export function canInstall(): boolean {
  return deferred !== null;
}

/**
 * promptInstall
 *
 * Shows the browser's install prompt.
 *
 * @returns {Promise<boolean>} True when the user accepted.
 */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const ev = deferred;
  deferred = null;
  await ev.prompt();
  const choice = await ev.userChoice;
  notify();
  return choice.outcome === "accepted";
}

/**
 * onInstallChange
 *
 * Subscribes to install availability changes.
 *
 * @param {() => void} fn - Called when availability changes.
 * @returns {() => void} Unsubscribe function.
 */
export function onInstallChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
