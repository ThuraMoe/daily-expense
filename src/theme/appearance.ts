/**
 * Themes & Color: the saved appearance, the list of themes, and the seasonal rule
 * (which festival theme shows on a given day). Plan: `.ai-rules/design/themes.md`.
 *
 * Everything here is plain data and pure functions, so the browser tests can check
 * the date rules directly (see `window.__theme` in AppearanceContext).
 */

/** The six themes. "color", "forest", "christmas" and "newyear" are built so far. */
export type ThemeId = "color" | "forest" | "christmas" | "newyear" | "valentine" | "thingyan";

/** The three colors of the Color theme. Only "blue" is built so far. */
export type ColorId = "blue" | "violet" | "plum";

/** What the user chose, saved in Firebase (`preferences/appearance`) and in the browser. */
export interface Appearance {
  /** The user's own theme (a festival theme may replace it on its days). */
  theme: ThemeId;
  /** The color of the Color theme (kept while another theme is used). */
  color: ColorId;
  /** On: festival themes turn on by themselves on their days. */
  seasonal: boolean;
  /** On: gentle animations such as falling snow (also off when the phone asks for reduced motion). */
  animations: boolean;
}

/** New users: the Color theme with Blue (today's look). Seasonal themes and animations on. */
export const DEFAULT_APPEARANCE: Appearance = { theme: "color", color: "blue", seasonal: true, animations: true };

/** Browser storage key for the saved appearance (JSON). */
export const APPEARANCE_KEY = "appearance";
/** Browser storage key for the theme shown and the days it holds, read by the start-up script in index.html. */
export const ACTIVE_THEME_KEY = "appearance-active";

/** One theme as shown on the Themes & Color page. */
export interface ThemeInfo {
  id: ThemeId;
  name: string;
  /** "Any day", or the festival dates, e.g. "15 – 28 Dec". */
  when: string;
  /** Built and ready to use (the others show "Coming soon"). */
  built: boolean;
  /** Preview gradient for its card. */
  preview: string;
  /** Two small dots that stand for the theme (Me → Themes & Color row). */
  dots: [string, string];
}

/** The six themes in page order. */
export const THEMES: ThemeInfo[] = [
  { id: "color", name: "Color", when: "Any day", built: true, preview: "linear-gradient(140deg,#4fb6ff,#2b62ff 55%,#1426f5)", dots: ["#1b2bff", "#4fb6ff"] },
  { id: "forest", name: "Forest", when: "Any day", built: true, preview: "linear-gradient(140deg,#1f6b45,#14532d 55%,#0c3b20)", dots: ["#14532d", "#8fb04a"] },
  { id: "christmas", name: "Christmas", when: "15 – 28 Dec", built: true, preview: "linear-gradient(140deg,#b3243a,#8e1b2c 55%,#5a0f1c)", dots: ["#8e1b2c", "#c9a227"] },
  { id: "newyear", name: "New Year", when: "29 Dec – 4 Jan", built: true, preview: "linear-gradient(140deg,#7b5bc9,#5f3fb0 55%,#43288a)", dots: ["#5f3fb0", "#f5b73b"] },
  { id: "valentine", name: "Valentine", when: "4 – 17 Feb", built: false, preview: "linear-gradient(140deg,#ff9cbc,#e0457b 55%,#a51d4f)", dots: ["#e0457b", "#ff9cbc"] },
  { id: "thingyan", name: "Thingyan", when: "3 – 20 Apr", built: false, preview: "linear-gradient(140deg,#8fdcf2,#2a9fd6 55%,#1a6fb0)", dots: ["#2a9fd6", "#8fdcf2"] },
];

/** One color of the Color theme. */
export interface ColorInfo {
  id: ColorId;
  name: string;
  /** Circle gradient on the Color tab. */
  swatch: string;
  /** Ring around the saved circle. */
  ring: string;
  built: boolean;
}

/** The three colors of the Color theme. */
export const COLORS: ColorInfo[] = [
  { id: "blue", name: "Blue", swatch: "linear-gradient(140deg,#4fb6ff,#2b62ff 55%,#1426f5)", ring: "#2c63ff", built: true },
  { id: "violet", name: "Violet", swatch: "linear-gradient(140deg,#9b7bff,#6a3df0 55%,#4b1fc8)", ring: "#6a3df0", built: false },
  { id: "plum", name: "Plum", swatch: "linear-gradient(140deg,#d9558f,#9a2f8e 55%,#5a1d66)", ring: "#9a2f8e", built: false },
];

/**
 * themeInfo
 *
 * Looks up a theme by id.
 *
 * @param {ThemeId} id - The theme.
 * @returns {ThemeInfo} Its page data.
 */
export function themeInfo(id: ThemeId): ThemeInfo {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/**
 * parseAppearance
 *
 * Reads a saved appearance (from Firebase or the browser), filling anything missing
 * or unknown with the default, and falling back from a theme or color that is not
 * built yet to the Color theme / Blue.
 *
 * @param {unknown} raw - The stored value.
 * @returns {Appearance} A complete, usable appearance.
 */
export function parseAppearance(raw: unknown): Appearance {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof Appearance, unknown>>;
  const theme = THEMES.find((t) => t.id === v.theme && t.built)?.id ?? DEFAULT_APPEARANCE.theme;
  const color = COLORS.find((c) => c.id === v.color && c.built)?.id ?? DEFAULT_APPEARANCE.color;
  return {
    theme,
    color,
    seasonal: typeof v.seasonal === "boolean" ? v.seasonal : DEFAULT_APPEARANCE.seasonal,
    animations: typeof v.animations === "boolean" ? v.animations : DEFAULT_APPEARANCE.animations,
  };
}

/* ── Seasonal dates ── */

/** A festival: its main days (first and last, "MM-DD") for a year. */
export interface Festival {
  id: ThemeId;
  /** Main days of the festival in that year, as [first, last] "MM-DD". */
  days: (year: number) => [string, string];
}

/**
 * Thingyan water festival and Myanmar New Year, per year: [first water day, New Year's
 * day]. The dates follow the Myanmar calendar and can move by a day; check the
 * official announcement each year and correct this table if needed.
 */
export const THINGYAN_DAYS: Record<number, [string, string]> = {
  2026: ["04-13", "04-17"],
  2027: ["04-13", "04-17"],
  2028: ["04-13", "04-17"],
  2029: ["04-13", "04-17"],
  2030: ["04-13", "04-17"],
  2031: ["04-13", "04-17"],
  2032: ["04-13", "04-17"],
  2033: ["04-13", "04-17"],
  2034: ["04-13", "04-17"],
  2035: ["04-13", "04-17"],
};

/** The four festival themes and their main days. */
export const FESTIVALS: Festival[] = [
  { id: "christmas", days: () => ["12-25", "12-25"] },
  { id: "newyear", days: () => ["01-01", "01-01"] },
  { id: "valentine", days: () => ["02-14", "02-14"] },
  { id: "thingyan", days: (y) => THINGYAN_DAYS[y] ?? ["04-13", "04-17"] },
];

/** Each festival theme shows from this many days before its first day … */
const DAYS_BEFORE = 10;
/** … until this many days after its last day. */
const DAYS_AFTER = 3;

/** Milliseconds in a day. */
const DAY_MS = 86_400_000;

/**
 * dayNumber
 *
 * Counts days since 1970-01-01 for a "YYYY-MM-DD" date (time zones play no part).
 *
 * @param {string} date - "YYYY-MM-DD".
 * @returns {number} Whole days.
 */
function dayNumber(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

/**
 * dateOf
 *
 * The "YYYY-MM-DD" date of a day number (see dayNumber).
 *
 * @param {number} n - Days since 1970-01-01.
 * @returns {string} "YYYY-MM-DD".
 */
function dateOf(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/**
 * festivalOn
 *
 * Which festival theme shows on a day by the seasonal rule: each festival shows from
 * 10 days before its first main day until 3 days after its last. When two windows
 * overlap, the festival whose main day is closer wins; on a tie, the upcoming one.
 * Example: Christmas until 28 Dec, New Year from 29 Dec.
 *
 * @param {string} date - The day, "YYYY-MM-DD".
 * @param {Festival[]} festivals - The festivals to choose from (the app's list; tests pass their own).
 * @returns {ThemeId | null} The festival theme, or null on an ordinary day.
 */
export function festivalOn(date: string, festivals: Festival[] = FESTIVALS): ThemeId | null {
  const today = dayNumber(date);
  const year = Number(date.slice(0, 4));
  let best: { id: ThemeId; distance: number; upcoming: boolean } | null = null;
  for (const f of festivals) {
    // A window can start in the year before (New Year) or end in the next one.
    for (const y of [year - 1, year, year + 1]) {
      const [first, last] = f.days(y).map((md) => dayNumber(`${y}-${md}`));
      if (today < first - DAYS_BEFORE || today > last + DAYS_AFTER) continue;
      const distance = today < first ? first - today : today > last ? today - last : 0;
      const upcoming = today < first;
      if (
        !best ||
        distance < best.distance ||
        (distance === best.distance && upcoming && !best.upcoming)
      )
        best = { id: f.id, distance, upcoming };
    }
  }
  return best?.id ?? null;
}

/**
 * activeTheme
 *
 * The theme to show on a day: with Seasonal themes on, a built festival theme replaces
 * the user's theme in its window; otherwise (or when the festival of the day is not
 * built yet) the user's own theme.
 *
 * @param {Appearance} appearance - The user's choices.
 * @param {string} date - The day, "YYYY-MM-DD".
 * @returns {ThemeId} The theme shown.
 */
export function activeTheme(appearance: Appearance, date: string): ThemeId {
  if (appearance.seasonal) {
    const f = festivalOn(date);
    if (f && themeInfo(f).built) return f;
  }
  return themeInfo(appearance.theme).built ? appearance.theme : "color";
}

/**
 * activeSpan
 *
 * The theme shown on a day and the run of days around it that show the same theme
 * (looked up to 40 days each way). The start-up script in index.html uses this to
 * pick the theme before the app loads, without its own copy of the date rules.
 *
 * @param {Appearance} appearance - The user's choices.
 * @param {string} date - The day, "YYYY-MM-DD".
 * @returns {{ theme: ThemeId, from: string, to: string }} The theme and its first and last day.
 */
export function activeSpan(appearance: Appearance, date: string): { theme: ThemeId; from: string; to: string } {
  const theme = activeTheme(appearance, date);
  const n = dayNumber(date);
  let from = n;
  let to = n;
  while (n - from < 40 && activeTheme(appearance, dateOf(from - 1)) === theme) from--;
  while (to - n < 40 && activeTheme(appearance, dateOf(to + 1)) === theme) to++;
  return { theme, from: dateOf(from), to: dateOf(to) };
}

/**
 * statusBarColor
 *
 * The phone status-bar color (`<meta name="theme-color">`) for a theme.
 *
 * @param {ThemeId} theme - The theme shown.
 * @param {boolean} dark - Dark mode.
 * @returns {string} A hex color.
 */
export function statusBarColor(theme: ThemeId, dark: boolean): string {
  if (theme === "christmas") return dark ? "#24100f" : "#f6efe2";
  if (theme === "forest") return dark ? "#0e2c25" : "#f3f4e8";
  if (theme === "newyear") return dark ? "#151029" : "#f6ebf6";
  return dark ? "#12121a" : "#f3f3f5";
}
