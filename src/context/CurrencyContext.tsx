import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { get, getDatabase, limitToFirst, onValue, query, ref, set } from "firebase/database";

import { app } from "@/firebaseConfig";
import { useAuth } from "@/context/AuthContext";
import { LEGACY_CURRENCIES, MAX_CURRENCIES, setActiveCurrencies } from "@/utils/money";

interface CurrencyValue {
  /** The user's currencies (codes, 1 to 3), in their order; the first is shown first. */
  currencies: string[];
  /** True once the choice is known (read from Firebase, or the user is asked). */
  ready: boolean;
  /** True for a new user who has not chosen yet: the app asks before anything else. */
  needsSetup: boolean;
  /** Saves the user's currencies (1 to 3 codes, in order). */
  setCurrencies: (codes: string[]) => void;
}

const CurrencyContext = createContext<CurrencyValue>({
  currencies: LEGACY_CURRENCIES,
  ready: false,
  needsSetup: false,
  setCurrencies: () => undefined,
});

/** Country → its currency, to suggest one to a new user (most likely users first). */
const REGION_CURRENCY: Record<string, string> = {
  US: "USD", KH: "KHR", MM: "MMK", TH: "THB", SG: "SGD", VN: "VND", LA: "LAK", MY: "MYR", ID: "IDR",
  PH: "PHP", JP: "JPY", CN: "CNY", KR: "KRW", IN: "INR", GB: "GBP", AU: "AUD", CA: "CAD", NZ: "NZD",
  HK: "HKD", TW: "TWD", AE: "AED", CH: "CHF", DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR", NL: "EUR",
  IE: "EUR", PT: "EUR", AT: "EUR", BE: "EUR", FI: "EUR", GR: "EUR",
};

/**
 * suggestCurrency
 *
 * Guesses the user's currency from the device's language and region
 * (e.g. "th-TH" → "THB"). Falls back to "USD".
 *
 * @returns {string} A currency code.
 */
export function suggestCurrency(): string {
  try {
    const region = new Intl.Locale(navigator.language).maximize().region ?? "";
    return REGION_CURRENCY[region] ?? "USD";
  } catch {
    return "USD";
  }
}

/**
 * CurrencyProvider
 *
 * Reads and saves the user's currencies (up to 3 at a time, chosen on Me →
 * Currencies). A user who already has expenses but never chose keeps the three
 * built-in ones ($, ៛, Ks) and nothing changes for them; a new user is asked once.
 * Also tells the money helpers which currencies are chosen.
 *
 * Firebase path: /expenses/users/{uid}/preferences/currencies (["usd", "khr", …])
 *
 * @param {{ children: ReactNode }} props
 */
export const CurrencyProvider = ({ children }: { children: ReactNode }) => {
  const { currentUser } = useAuth();
  const [currencies, setState] = useState<string[]>(LEGACY_CURRENCIES);
  const [ready, setReady] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    setReady(false);
    setNeedsSetup(false);
    if (!currentUser) return;
    const base = `expenses/users/${currentUser.uid}`;
    const db = getDatabase(app);
    return onValue(
      ref(db, `${base}/preferences/currencies`),
      async (snap) => {
        const raw = snap.val();
        const list = Array.isArray(raw)
          ? raw.filter((c): c is string => typeof c === "string").map((c) => c.toUpperCase()).slice(0, MAX_CURRENCIES)
          : [];
        if (list.length > 0) {
          setActiveCurrencies(list);
          setState(list);
          setNeedsSetup(false);
          setReady(true);
          return;
        }
        // Never chosen: someone with expenses keeps the built-in three; a new user is asked.
        try {
          const any = await get(query(ref(db, `${base}/daily-expenses`), limitToFirst(1)));
          if (any.exists()) {
            const keep = LEGACY_CURRENCIES.map((c) => c.toLowerCase());
            await set(ref(db, `${base}/preferences/currencies`), keep);
            return; // onValue runs again with the saved list.
          }
        } catch (err) {
          console.error("Failed to check for expenses:", err);
        }
        setNeedsSetup(true);
        setReady(true);
      },
      (err) => {
        console.error("Failed to read currencies:", err);
        setReady(true);
      }
    );
  }, [currentUser]);

  const setCurrencies = (codes: string[]) => {
    if (!currentUser) return;
    const list = [...new Set(codes.map((c) => c.toUpperCase()))].slice(0, MAX_CURRENCIES);
    if (list.length === 0) return;
    setActiveCurrencies(list);
    setState(list);
    setNeedsSetup(false);
    set(
      ref(getDatabase(app), `expenses/users/${currentUser.uid}/preferences/currencies`),
      list.map((c) => c.toLowerCase())
    ).catch((err) => console.error("Failed to save currencies:", err));
  };

  return (
    <CurrencyContext.Provider value={{ currencies, ready, needsSetup, setCurrencies }}>
      {children}
    </CurrencyContext.Provider>
  );
};

/**
 * useCurrencies
 *
 * Returns the user's currencies and the setter.
 *
 * @returns {CurrencyValue} Currencies state and setter.
 */
export const useCurrencies = (): CurrencyValue => useContext(CurrencyContext);
