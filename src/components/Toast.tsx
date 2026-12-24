import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

interface ToastOptions {
  /** The message, e.g. "Coffee won't count in totals". */
  message: ReactNode;
  /** Optional button text (e.g. "Undo") and what it does. */
  action?: { label: string; onClick: () => void };
}

interface ToastValue {
  /** Shows a short message at the bottom for about 4 seconds (replaces any shown one). */
  show: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastValue>({ show: () => undefined });

const SHOW_MS = 4000;

/**
 * ToastProvider
 *
 * Shows one short message at a time at the bottom of the screen, with an optional
 * button such as "Undo". It closes by itself after about 4 seconds, or with ×.
 * On phone it sits just above the bottom bar.
 *
 * @param {{ children: ReactNode }} props
 */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toast, setToast] = useState<(ToastOptions & { key: number }) | null>(null);
  const [bottom, setBottom] = useState(24);
  const timer = useRef<number | undefined>(undefined);

  const hide = useCallback(() => {
    window.clearTimeout(timer.current);
    setToast(null);
  }, []);

  const show = useCallback((options: ToastOptions) => {
    window.clearTimeout(timer.current);
    // Above the phone's bottom bar when it is shown.
    const bar = document.querySelector<HTMLElement>("[data-bottom-bar]");
    // (offsetParent is always null for a fixed element, so check its size instead.)
    const barH = bar ? bar.getBoundingClientRect().height : 0;
    setBottom(barH + (barH ? 10 : 24));
    setToast({ ...options, key: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), SHOW_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 z-[80] flex justify-center px-4" style={{ bottom }}>
          <div
            key={toast.key}
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex min-h-[52px] max-w-[460px] animate-[tip-in_160ms_ease-out] items-center gap-3 rounded-[18px] bg-inverse py-2 pl-4 pr-2 text-[15px] font-semibold text-inverse-foreground shadow-panel"
          >
            <span className="min-w-0 flex-1">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  hide();
                }}
                className="h-10 flex-none rounded-[12px] px-3 font-bold text-[#8c9bff] dark:text-blue"
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Close message"
              onClick={hide}
              className="flex h-10 w-8 flex-none items-center justify-center text-lg opacity-70"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

/**
 * useToast
 *
 * @returns {ToastValue} `show` for a short message at the bottom.
 */
export const useToast = (): ToastValue => useContext(ToastContext);
