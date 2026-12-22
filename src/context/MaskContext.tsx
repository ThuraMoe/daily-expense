import { createContext, useContext, useEffect, useState } from "react";
import { get, getDatabase, ref, set } from "firebase/database";

import { app } from "@/firebaseConfig";
import { useAuth } from "@/context/AuthContext";

interface MaskContextValue {
  /** Whether amounts are blurred right now. */
  masked: boolean;
  /** Blurs or shows amounts. */
  toggleMask: () => void;
  /**
   * The "Hide amounts when app opens" setting: true / false, or null when it was
   * never set (then the app opens the way it was last left).
   */
  maskOnOpen: boolean | null;
  /** Saves the "Hide amounts when app opens" setting. */
  setMaskOnOpen: (value: boolean) => void;
}

const MaskContext = createContext<MaskContextValue | null>(null);

/**
 * MaskProvider
 *
 * Manages the amount-masking toggle. On login it reads the user's preferences:
 * - maskOnOpen set (from Me → "Hide amounts when app opens"): the app opens
 *   hidden or shown as chosen, and the eye button only changes the current visit.
 * - maskOnOpen not set (older setup): the app opens the way the eye button was
 *   last left, and each toggle is saved (maskAmounts). Defaults to hidden.
 *
 * Firebase paths: /expenses/users/{uid}/preferences/maskOnOpen and .../maskAmounts
 *
 * @param {{ children: React.ReactNode }} props
 */
export const MaskProvider = ({ children }: { children: React.ReactNode }) => {
  const { currentUser } = useAuth() as unknown as { currentUser: { uid: string } | null };
  const [masked, setMasked] = useState(true);
  const [maskOnOpen, setMaskOnOpenState] = useState<boolean | null>(null);

  useEffect(() => {
    setMasked(true);
    setMaskOnOpenState(null);
    if (!currentUser) return;
    let cancelled = false;
    get(ref(getDatabase(app), `expenses/users/${currentUser.uid}/preferences`))
      .then((snap) => {
        if (cancelled) return;
        const prefs = (snap.val() ?? {}) as { maskAmounts?: boolean; maskOnOpen?: boolean };
        const onOpen = typeof prefs.maskOnOpen === "boolean" ? prefs.maskOnOpen : null;
        setMaskOnOpenState(onOpen);
        setMasked(onOpen ?? (typeof prefs.maskAmounts === "boolean" ? prefs.maskAmounts : true));
      })
      .catch((err) => console.error("Failed to read preferences:", err));
    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  /**
   * toggleMask
   *
   * Flips the masked state. Saves it only when "Hide amounts when app opens" was never set.
   */
  const toggleMask = () => {
    const next = !masked;
    setMasked(next);
    if (!currentUser || maskOnOpen !== null) return;
    set(ref(getDatabase(app), `expenses/users/${currentUser.uid}/preferences/maskAmounts`), next).catch((err) =>
      console.error("Failed to save mask preference:", err)
    );
  };

  /**
   * setMaskOnOpen
   *
   * Saves the "Hide amounts when app opens" setting.
   *
   * @param {boolean} value - true = open with amounts hidden.
   */
  const setMaskOnOpen = (value: boolean) => {
    setMaskOnOpenState(value);
    if (!currentUser) return;
    set(ref(getDatabase(app), `expenses/users/${currentUser.uid}/preferences/maskOnOpen`), value).catch((err) =>
      console.error("Failed to save setting:", err)
    );
  };

  return (
    <MaskContext.Provider value={{ masked, toggleMask, maskOnOpen, setMaskOnOpen }}>
      {children}
    </MaskContext.Provider>
  );
};

/**
 * useMask
 *
 * Returns the masked state, the toggle, and the "Hide amounts when app opens" setting.
 * Must be used inside a MaskProvider.
 *
 * @returns {MaskContextValue}
 */
export const useMask = () => {
  const ctx = useContext(MaskContext);
  if (!ctx) throw new Error("useMask must be used within MaskProvider");
  return ctx;
};
