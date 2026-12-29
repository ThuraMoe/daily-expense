/**
 * Demo mode: try the app without signing in.
 *
 * A visitor starts the demo with "Try demo" on the login page or the /demo link.
 * The demo is kept apart from the real app in every way:
 * - Firebase is never used: no sign-in, no database (src/data/db.ts and
 *   src/firebaseConfig.ts refuse every call while the demo is on).
 * - Sample data lives in this browser tab only (sessionStorage), so it is gone when
 *   the tab closes, on "Leave demo" and on "Sign in".
 * - Device choices (light / dark, theme, last currency, hints) are kept in the tab
 *   too, under keys that start with "demo:", so the demo never reads or changes the
 *   choices a signed-in person saved on the same browser (see appStorage).
 *
 * Plan and rules: `.ai-rules/DECISIONS.md`, "Demo mode".
 */

/** sessionStorage key that turns the demo on for this tab ("1"). index.html reads it too. */
export const DEMO_FLAG_KEY = "demo-mode";
/** Every other demo key starts with this (sessionStorage). index.html reads it too. */
export const DEMO_PREFIX = "demo:";
/** The made-up account id the demo uses inside its own sample data. Never a real one. */
export const DEMO_UID = "demo";

/**
 * demoFlagOn
 *
 * Reads, right now, whether this tab is in demo mode.
 *
 * @returns {boolean} True while the demo is on.
 */
export function demoFlagOn(): boolean {
  try {
    return sessionStorage.getItem(DEMO_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

/** True when this page load started in demo mode. It never changes until the next load. */
export const IS_DEMO: boolean = demoFlagOn();

/**
 * clearDemo
 *
 * Removes the demo switch and every demo key (sample data and demo choices) from this tab.
 */
function clearDemo(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && (k === DEMO_FLAG_KEY || k.startsWith(DEMO_PREFIX))) keys.push(k);
    }
    keys.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // Storage blocked: nothing was saved either.
  }
}

/**
 * startDemo
 *
 * Turns the demo on for this tab with fresh sample data and reloads the app at Home.
 * The reload makes sure nothing from before (memory, listeners) carries into the demo.
 *
 * @returns {boolean} False when this browser blocks tab storage (the demo cannot start).
 */
export function startDemo(): boolean {
  clearDemo();
  try {
    sessionStorage.setItem(DEMO_FLAG_KEY, "1");
  } catch {
    return false;
  }
  window.location.replace("/");
  return true;
}

/**
 * leaveDemo
 *
 * Ends the demo: drops the sample data and the demo choices, then reloads the app at
 * the login page (also used by the demo's "Sign in" button).
 */
export function leaveDemo(): void {
  clearDemo();
  window.location.replace("/login");
}

/**
 * appStorage
 *
 * Where the app keeps small device choices (light / dark, theme, last currency, hints).
 * Normally the browser's localStorage. In the demo, this tab's sessionStorage with the
 * "demo:" prefix, so the demo never reads or overwrites the signed-in person's choices.
 * Every call is wrapped by its caller in try/catch, as storage can be blocked.
 */
export const appStorage = {
  getItem(key: string): string | null {
    return IS_DEMO ? sessionStorage.getItem(DEMO_PREFIX + key) : localStorage.getItem(key);
  },
  setItem(key: string, value: string): void {
    if (IS_DEMO) sessionStorage.setItem(DEMO_PREFIX + key, value);
    else localStorage.setItem(key, value);
  },
};
