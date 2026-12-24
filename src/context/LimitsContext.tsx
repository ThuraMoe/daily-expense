import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getDatabase, onValue, ref, set, update } from "firebase/database";

import { app } from "@/firebaseConfig";
import { useAuth } from "@/context/AuthContext";
import { todayKey } from "@/utils/period";
import { LEGACY_CURRENCIES, currencyCode } from "@/utils/money";

/** "day" = a daily limit, "month" = a monthly limit. */
export type LimitKind = "day" | "month";

/**
 * One limit set for one month. `v` is the amount; 0 means "no limit" (it stops a
 * limit carried from an earlier month). `once` marks a limit set for a month that
 * had already finished: it counts for that month only and is not carried on.
 */
interface LimitEntry {
  v: number;
  once?: boolean;
}

/** Limits set per month: month (YYYY-MM) → currency code → kind → entry. */
type MonthEntries = Record<string, Record<string, Partial<Record<LimitKind, LimitEntry>>>>;

/** The limit that counts for a month, and where it comes from. */
export interface ResolvedLimit {
  /** The amount, or undefined for no limit. */
  value?: number;
  /** The month it was set in, or null when no month set one. */
  from: string | null;
  /** True when it was set for this very month (not carried from an earlier one). */
  own: boolean;
}

/** A currency's day and month limit for one month (only amounts above 0). */
export interface CurrencyLimit {
  day?: number;
  month?: number;
}

interface LimitsValue {
  /** "Show on Home": off hides the limits everywhere and keeps them saved. */
  show: boolean;
  /** Whether any limit was ever set. */
  hasAny: boolean;
  /** The limit that counts for a currency, kind and month (whether or not shown). */
  resolve: (currency: string, kind: LimitKind, month: string) => ResolvedLimit;
  /** A currency's day and month limit for a month, only while "Show on Home" is on. */
  limitFor: (currency: string, month: string) => CurrencyLimit;
  /**
   * Sets one month's limit: a number (0 = no limit) or null to clear that month's
   * own value (it then follows the month before).
   */
  setLimit: (currency: string, kind: LimitKind, month: string, value: number | null) => void;
  /** Saves the "Show on Home" switch. */
  setShow: (show: boolean) => void;
}

// Each currency is saved under its code in lower case ("usd", "thb" …).
const keyOf = (currency: string) => currencyCode(currency).toLowerCase();

// Limits from before they were set per month (one value for every month) were all
// made in December 2026, the month the feature started; they become that month's.
const FIRST_MONTH = "2026-12";

const LimitsContext = createContext<LimitsValue>({
  show: false,
  hasAny: false,
  resolve: () => ({ from: null, own: false }),
  limitFor: () => ({}),
  setLimit: () => undefined,
  setShow: () => undefined,
});

/**
 * readEntries
 *
 * Reads the saved months (keeps only valid amounts).
 *
 * @param {unknown} raw - The value at preferences/limits/months.
 * @returns {MonthEntries} Limits per month.
 */
function readEntries(raw: unknown): MonthEntries {
  const out: MonthEntries = {};
  for (const [month, byCode] of Object.entries((raw ?? {}) as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}$/.test(month)) continue;
    for (const [code, byKind] of Object.entries((byCode ?? {}) as Record<string, unknown>)) {
      for (const kind of ["day", "month"] as const) {
        const e = (byKind as Record<string, unknown> | null)?.[kind] as { v?: unknown; once?: unknown } | undefined;
        const v = Number(e?.v);
        if (!e || !Number.isFinite(v) || v < 0) continue;
        ((out[month] ??= {})[code] ??= {})[kind] = { v, ...(e.once === true ? { once: true } : {}) };
      }
    }
  }
  return out;
}

/**
 * resolveEntry
 *
 * Finds the limit that counts for a month: the month's own entry if it has one,
 * otherwise the latest earlier month's entry that carries on (not `once`).
 *
 * @param {MonthEntries} entries - Limits per month.
 * @param {string} code - Currency code (usd, khr, mmk).
 * @param {LimitKind} kind - "day" or "month".
 * @param {string} month - YYYY-MM.
 * @returns {ResolvedLimit} The amount and where it comes from.
 */
function resolveEntry(entries: MonthEntries, code: string, kind: LimitKind, month: string): ResolvedLimit {
  const own = entries[month]?.[code]?.[kind];
  if (own) return { value: own.v > 0 ? own.v : undefined, from: month, own: true };
  const earlier = Object.keys(entries)
    .filter((m) => m < month)
    .sort()
    .reverse();
  for (const m of earlier) {
    const e = entries[m]?.[code]?.[kind];
    if (e && !e.once) return { value: e.v > 0 ? e.v : undefined, from: m, own: false };
  }
  return { from: null, own: false };
}

/**
 * LimitsProvider
 *
 * Reads and saves spending limits per month and currency, and the "Show on Home"
 * switch. Rules: a limit set for this month or a later one counts from that month
 * on, until another month sets its own; a limit set for a month that has already
 * finished counts for that month only; months before any limit have none. Limits
 * only show spending against a number: nothing is blocked, no reminders.
 *
 * Firebase path: /expenses/users/{uid}/preferences/limits
 * ({ show, months: { "YYYY-MM": { usd: { day: { v, once? }, month: { v, once? } }, khr, mmk } } })
 *
 * @param {{ children: ReactNode }} props
 */
export const LimitsProvider = ({ children }: { children: ReactNode }) => {
  const { currentUser } = useAuth();
  const [show, setShowState] = useState(false);
  const [entries, setEntries] = useState<MonthEntries>({});

  const base = currentUser ? `expenses/users/${currentUser.uid}/preferences/limits` : null;

  useEffect(() => {
    setShowState(false);
    setEntries({});
    if (!currentUser) return;
    const path = `expenses/users/${currentUser.uid}/preferences/limits`;
    return onValue(
      ref(getDatabase(app), path),
      (snap) => {
        const v = (snap.val() ?? {}) as Record<string, unknown>;
        setShowState(v.show === true);
        // Move limits saved before months existed into December 2026 (once).
        const legacy: Record<string, unknown> = {};
        for (const code of LEGACY_CURRENCIES.map(keyOf)) {
          const c = v[code] as { day?: unknown; month?: unknown } | undefined;
          if (!c) continue;
          legacy[code] = null;
          for (const kind of ["day", "month"] as const) {
            const n = Number(c[kind]);
            if (n > 0) legacy[`months/${FIRST_MONTH}/${code}/${kind}`] = { v: n };
          }
        }
        if (Object.keys(legacy).length > 0) {
          update(ref(getDatabase(app), path), legacy).catch((err) => console.error("Failed to move old limits:", err));
          return;
        }
        setEntries(readEntries(v.months));
      },
      (err) => console.error("Failed to read spending limits:", err)
    );
  }, [currentUser]);

  const resolve = (currency: string, kind: LimitKind, month: string) =>
    resolveEntry(entries, keyOf(currency), kind, month);

  const limitFor = (currency: string, month: string): CurrencyLimit => {
    if (!show) return {};
    const day = resolve(currency, "day", month).value;
    const mon = resolve(currency, "month", month).value;
    return { ...(day ? { day } : {}), ...(mon ? { month: mon } : {}) };
  };

  const setLimit = (currency: string, kind: LimitKind, month: string, value: number | null) => {
    const code = keyOf(currency);
    if (!base) return;
    const entry: LimitEntry | null =
      value === null || !Number.isFinite(value) || value < 0
        ? null
        : { v: value, ...(month < todayKey().slice(0, 7) ? { once: true } : {}) };
    setEntries((prev) => {
      const next: MonthEntries = { ...prev, [month]: { ...prev[month], [code]: { ...prev[month]?.[code] } } };
      if (entry) next[month][code][kind] = entry;
      else delete next[month][code][kind];
      return next;
    });
    set(ref(getDatabase(app), `${base}/months/${month}/${code}/${kind}`), entry).catch((err) =>
      console.error("Failed to save spending limit:", err)
    );
  };

  const setShow = (value: boolean) => {
    if (!base) return;
    setShowState(value);
    set(ref(getDatabase(app), `${base}/show`), value).catch((err) =>
      console.error("Failed to save spending limits switch:", err)
    );
  };

  const hasAny = Object.values(entries).some((byCode) =>
    Object.values(byCode).some((byKind) => Object.values(byKind).some((e) => e && e.v > 0))
  );

  return (
    <LimitsContext.Provider value={{ show, hasAny, resolve, limitFor, setLimit, setShow }}>
      {children}
    </LimitsContext.Provider>
  );
};

/**
 * useLimits
 *
 * Returns the spending limits (per month) and the setters.
 *
 * @returns {LimitsValue} Limits state and setters.
 */
export const useLimits = (): LimitsValue => useContext(LimitsContext);
