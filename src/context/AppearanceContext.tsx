import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { get, getDatabase, ref, set } from "@/data/db";

import { app } from "@/firebaseConfig";
import { appStorage } from "@/demo/mode";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { todayKey } from "@/utils/period";
import {
  ACTIVE_THEME_KEY,
  APPEARANCE_KEY,
  activeSpan,
  parseAppearance,
  statusBarColor,
  type Appearance,
  type ThemeId,
} from "@/theme/appearance";

interface AppearanceContextValue {
  /** What the user chose (theme, color, seasonal, animations). */
  appearance: Appearance;
  /** Changes some of the choices and saves them (browser and Firebase). */
  setAppearance: (change: Partial<Appearance>) => void;
  /** The theme shown now (a festival theme may replace the user's own on its days). */
  active: ThemeId;
  /** True when the theme shown is a festival theme that replaced the user's own theme. */
  seasonalNow: boolean;
  /** Gentle animations may run: the Animations setting is on and the phone does not ask for reduced motion. */
  motion: boolean;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

/**
 * readSaved
 *
 * Reads the appearance saved in this browser (the default when there is none).
 *
 * @returns {Appearance} The saved appearance.
 */
function readSaved(): Appearance {
  try {
    const raw = appStorage.getItem(APPEARANCE_KEY);
    return parseAppearance(raw ? JSON.parse(raw) : null);
  } catch {
    return parseAppearance(null);
  }
}

/**
 * useReducedMotion
 *
 * Follows the phone's "reduce motion" setting, including live changes.
 *
 * @returns {boolean} True when the phone asks for reduced motion.
 */
function useReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/**
 * AppearanceProvider
 *
 * Provides the Themes & Color choices to the app. Reads them from the browser at once
 * (so the first screen already has the right theme; index.html applies it even before
 * React loads), then from Firebase when the user is signed in. Puts the theme shown
 * on <html> as `data-theme` (and `data-color`; `data-motion` says whether animations may run), sets the phone status-bar color, and
 * saves every change in the browser and in Firebase. Checks the date again when the
 * app comes back to the front, so a festival theme starts or ends on its day.
 *
 * Firebase path: /expenses/users/{uid}/preferences/appearance = { theme, color, seasonal, animations }
 *
 * @param {{ children: React.ReactNode }} props
 */
export const AppearanceProvider = ({ children }: { children: React.ReactNode }) => {
  const { currentUser } = useAuth() as unknown as { currentUser: { uid: string } | null };
  const [appearance, setState] = useState<Appearance>(readSaved);
  const [today, setToday] = useState(todayKey);
  const reduced = useReducedMotion();
  const dark = useTheme().theme === "dark";

  // Signed in: the choices saved in Firebase win over this browser's copy.
  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    get(ref(getDatabase(app), `expenses/users/${currentUser.uid}/preferences/appearance`))
      .then((snap) => {
        if (cancelled || !snap.exists()) return;
        const saved = parseAppearance(snap.val());
        setState(saved);
        try {
          appStorage.setItem(APPEARANCE_KEY, JSON.stringify(saved));
        } catch {
          // Ignore: the choice still applies for this visit.
        }
      })
      .catch((err) => console.error("Failed to read appearance:", err));
    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  // A new day can start or end a festival theme.
  useEffect(() => {
    const check = () => setToday(todayKey());
    const timer = window.setInterval(check, 15 * 60 * 1000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  const span = activeSpan(appearance, today);
  const active = span.theme;

  // Show the theme on <html>, keep a note for the start-up script, and color the status bar.
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = active;
    html.dataset.color = appearance.color;
    try {
      appStorage.setItem(ACTIVE_THEME_KEY, JSON.stringify(span));
    } catch {
      // Ignore: only the start-up script reads it.
    }
    // The status bar follows the app's own light / dark (Me page choice), not the phone's
    // setting, so both tags in index.html get the color of the look shown now.
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
      m.content = statusBarColor(active, dark);
    });
  }, [active, dark, appearance.color, span.from, span.to]); // eslint-disable-line react-hooks/exhaustive-deps

  const setAppearance = useCallback(
    (change: Partial<Appearance>) => {
      const next = parseAppearance({ ...appearance, ...change });
      setState(next);
      try {
        appStorage.setItem(APPEARANCE_KEY, JSON.stringify(next));
      } catch {
        // Ignore: the choice still applies for this visit.
      }
      if (currentUser)
        set(ref(getDatabase(app), `expenses/users/${currentUser.uid}/preferences/appearance`), next).catch((err) =>
          console.error("Failed to save appearance:", err)
        );
    },
    [appearance, currentUser]
  );

  const motion = appearance.animations && !reduced;
  useEffect(() => {
    document.documentElement.dataset.motion = motion ? "on" : "off";
  }, [motion]);

  const value: AppearanceContextValue = {
    appearance,
    setAppearance,
    active,
    seasonalNow: active !== appearance.theme,
    motion,
  };

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
};

/**
 * useAppearance
 *
 * Reads the Themes & Color choices and the theme shown now.
 * Must be used inside an AppearanceProvider.
 *
 * @returns {AppearanceContextValue}
 */
export const useAppearance = () => {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error("useAppearance must be used within AppearanceProvider");
  return ctx;
};

/**
 * useChristmas
 *
 * True while the Christmas theme is shown (decorations render only then).
 *
 * @returns {boolean}
 */
export const useChristmas = () => useAppearance().active === "christmas";

/**
 * useForest
 *
 * True while the Forest theme is shown (fir branches render only then).
 *
 * @returns {boolean}
 */
export const useForest = () => useAppearance().active === "forest";

/**
 * useNewYear
 *
 * True while the New Year theme is shown (its sky, greeting and sparkles render only then).
 *
 * @returns {boolean}
 */
export const useNewYear = () => useAppearance().active === "newyear";
