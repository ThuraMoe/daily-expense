import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getDatabase, onValue, ref, set } from "firebase/database";

import { app } from "@/firebaseConfig";
import { useAuth } from "@/context/AuthContext";

/** A limit for one currency; a missing value means "no limit". */
export interface CurrencyLimit {
  day?: number;
  month?: number;
}

/** All spending limits, keyed by currency symbol ($, ៛, Ks). */
export interface Limits {
  /** Show the limits on Home and History. Off keeps the amounts saved. */
  show: boolean;
  byCurrency: Record<string, CurrencyLimit>;
}

interface LimitsValue {
  limits: Limits;
  /** The day / month limit for a currency, only while "Show on Home" is on. */
  shownLimit: (currency: string) => CurrencyLimit;
  /** Saves one currency's day or month limit; null clears it. */
  setLimit: (currency: string, kind: "day" | "month", value: number | null) => void;
  /** Saves the "Show on Home" switch. */
  setShow: (show: boolean) => void;
}

// Firebase keys cannot hold "$", so each currency is saved under a plain code.
const KEY: Record<string, string> = { $: "usd", "៛": "khr", Ks: "mmk" };
const SYMBOL: Record<string, string> = { usd: "$", khr: "៛", mmk: "Ks" };

const EMPTY: Limits = { show: false, byCurrency: {} };

const LimitsContext = createContext<LimitsValue>({
  limits: EMPTY,
  shownLimit: () => ({}),
  setLimit: () => undefined,
  setShow: () => undefined,
});

/**
 * readLimits
 *
 * Turns the saved Firebase value into Limits (keeps only positive numbers).
 *
 * @param {unknown} raw - The value at preferences/limits.
 * @returns {Limits} The limits by currency symbol.
 */
function readLimits(raw: unknown): Limits {
  const v = (raw ?? {}) as Record<string, unknown>;
  const byCurrency: Record<string, CurrencyLimit> = {};
  for (const [code, sym] of Object.entries(SYMBOL)) {
    const c = (v[code] ?? {}) as { day?: unknown; month?: unknown };
    const day = Number(c.day);
    const month = Number(c.month);
    byCurrency[sym] = {
      ...(day > 0 ? { day } : {}),
      ...(month > 0 ? { month } : {}),
    };
  }
  return { show: v.show === true, byCurrency };
}

/**
 * LimitsProvider
 *
 * Reads and saves the daily and monthly spending limits (per currency) and the
 * "Show on Home" switch. Limits only show spending against a number: nothing is
 * ever blocked and no reminders are sent.
 *
 * Firebase path: /expenses/users/{uid}/preferences/limits
 * ({ show, usd: { day, month }, khr: {...}, mmk: {...} })
 *
 * @param {{ children: ReactNode }} props
 */
export const LimitsProvider = ({ children }: { children: ReactNode }) => {
  const { currentUser } = useAuth();
  const [limits, setLimits] = useState<Limits>(EMPTY);

  useEffect(() => {
    setLimits(EMPTY);
    if (!currentUser) return;
    return onValue(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/preferences/limits`),
      (snap) => setLimits(readLimits(snap.val())),
      (err) => console.error("Failed to read spending limits:", err)
    );
  }, [currentUser]);

  const base = currentUser ? `expenses/users/${currentUser.uid}/preferences/limits` : null;

  const setLimit = (currency: string, kind: "day" | "month", value: number | null) => {
    const code = KEY[currency];
    if (!base || !code) return;
    const clean = value !== null && value > 0 ? value : null;
    setLimits((prev) => {
      const cur = { ...prev.byCurrency[currency] };
      if (clean === null) delete cur[kind];
      else cur[kind] = clean;
      return { ...prev, byCurrency: { ...prev.byCurrency, [currency]: cur } };
    });
    set(ref(getDatabase(app), `${base}/${code}/${kind}`), clean).catch((err) =>
      console.error("Failed to save spending limit:", err)
    );
  };

  const setShow = (show: boolean) => {
    if (!base) return;
    setLimits((prev) => ({ ...prev, show }));
    set(ref(getDatabase(app), `${base}/show`), show).catch((err) =>
      console.error("Failed to save spending limits switch:", err)
    );
  };

  const shownLimit = (currency: string): CurrencyLimit => (limits.show ? limits.byCurrency[currency] ?? {} : {});

  return (
    <LimitsContext.Provider value={{ limits, shownLimit, setLimit, setShow }}>{children}</LimitsContext.Provider>
  );
};

/**
 * useLimits
 *
 * Returns the spending limits, the shown limit per currency and the setters.
 *
 * @returns {LimitsValue} Limits state and setters.
 */
export const useLimits = (): LimitsValue => useContext(LimitsContext);
