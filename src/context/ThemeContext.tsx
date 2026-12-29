import { createContext, useContext, useEffect, useState } from "react";
import { appStorage } from "@/demo/mode";

/** The theme actually shown. */
type Theme = "light" | "dark";

/** What the user picked: a fixed theme, or follow the device. */
export type ThemePreference = "light" | "dark" | "auto";

interface ThemeContextValue {
  /** The theme currently shown (Auto resolved to light or dark). */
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

/**
 * deviceTheme
 *
 * Returns the device's light/dark setting.
 *
 * @returns {Theme} "dark" when the device prefers dark, otherwise "light".
 */
function deviceTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * ThemeProvider
 *
 * Provides the light / dark / auto theme to the app. Applies the "dark" class to
 * <html>, saves the choice in localStorage, and follows the device setting
 * (including live changes) when the choice is Auto.
 *
 * @param {React.ReactNode} children - The app.
 */
export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [preference, setPreferenceState] = useState<ThemePreference>(readPreference);
  const [device, setDevice] = useState<Theme>(deviceTheme);

  // Follow live changes of the device setting.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setDevice(mq.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const theme: Theme = preference === "auto" ? device : preference;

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
