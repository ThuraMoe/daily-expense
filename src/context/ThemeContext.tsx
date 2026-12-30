import { createContext, useContext, useEffect, useState } from "react";
import { appStorage } from "@/demo/mode";

/** The theme actually shown. */
type Theme = "light" | "dark";

/** What the user picked: a fixed theme, or Auto (by the clock: light by day, dark at night). */
export type ThemePreference = "light" | "dark" | "auto";

interface ThemeContextValue {
  /** The theme currently shown (Auto resolved to light or dark by the clock). */
  theme: Theme;
  /** The user's choice: light, dark, or auto. */
  preference: ThemePreference;
  /** Sets the user's choice and saves it. */
  setPreference: (preference: ThemePreference) => void;
  /** Switches between light and dark (leaves Auto). */
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Local storage key; the value is "light", "dark" or "auto". */
const STORAGE_KEY = "theme";

/**
 * readPreference
 *
 * Reads the saved theme choice. Anything missing or unknown means Auto.
 *
 * @returns {ThemePreference} The saved choice.
 */
function readPreference(): ThemePreference {
  try {
    const stored = appStorage.getItem(STORAGE_KEY);
    if (stored === "dark" || stored === "light" || stored === "auto") return stored;
  } catch {
    // localStorage can be unavailable; fall back to Auto.
  }
  return "auto";
}

/** Auto shows light from this hour (6 AM, the phone's own time) … */
export const DAY_START_HOUR = 6;
/** … until this hour (6 PM), and dark from then until 6 AM. index.html uses the same hours. */
export const DAY_END_HOUR = 18;

/**
 * clockTheme
 *
 * The Auto theme for a moment: light from 6 AM to 6 PM on the phone's own clock,
 * dark otherwise. In Phnom Penh sunrise and sunset stay within about half an hour of
 * 6 all year, so fixed hours are close to real day and night without asking for the
 * phone's location.
 *
 * @param {Date} now - The moment.
 * @returns {Theme} "light" by day, "dark" at night.
 */
export function clockTheme(now: Date): Theme {
  const h = now.getHours();
  return h >= DAY_START_HOUR && h < DAY_END_HOUR ? "light" : "dark";
}

/**
 * msToNextSwitch
 *
 * Milliseconds from a moment to the next 6 AM or 6 PM, when Auto changes.
 *
 * @param {Date} now - The moment.
 * @returns {number} Milliseconds (at least 1).
 */
function msToNextSwitch(now: Date): number {
  const next = new Date(now);
  const h = now.getHours();
  if (h < DAY_START_HOUR) next.setHours(DAY_START_HOUR, 0, 0, 0);
  else if (h < DAY_END_HOUR) next.setHours(DAY_END_HOUR, 0, 0, 0);
  else {
    next.setDate(next.getDate() + 1);
    next.setHours(DAY_START_HOUR, 0, 0, 0);
  }
  return Math.max(1, next.getTime() - now.getTime());
}

/**
 * ThemeProvider
 *
 * Provides the light / dark / auto theme to the app. Applies the "dark" class to
 * <html> and saves the choice in this browser. Auto goes by the clock (see clockTheme):
 * it changes at 6 AM and 6 PM while the app is open, and is checked again whenever the
 * app comes back to the front (timers can sleep while it is in the background).
 *
 * @param {React.ReactNode} children - The app.
 */
export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [preference, setPreferenceState] = useState<ThemePreference>(readPreference);
  const [clock, setClock] = useState<Theme>(() => clockTheme(new Date()));

  // Auto: switch at the next 6 AM / 6 PM, and check again when the app comes back to the front.
  useEffect(() => {
    let timer = 0;
    const check = () => {
      window.clearTimeout(timer);
      const now = new Date();
      setClock(clockTheme(now));
      timer = window.setTimeout(check, msToNextSwitch(now) + 500);
    };
    check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, []);

  const theme: Theme = preference === "auto" ? clock : preference;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  // Saves and applies a new choice.
  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    try {
      appStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore: the choice still applies for this visit.
    }
  };

  const toggleTheme = () => setPreference(theme === "dark" ? "light" : "dark");

  return (
    <ThemeContext.Provider value={{ theme, preference, setPreference, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

/**
 * useTheme
 *
 * Reads the theme context.
 *
 * @returns {ThemeContextValue} Current theme, choice, and setters.
 */
export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
};
