import { useEffect, useRef, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";

import { useOnline } from "@/hooks/useOnline";

/**
 * OfflineScreen
 *
 * Covers the whole app while there is no internet, so nobody types an expense that
 * cannot be saved. Says what is wrong and what to do, and goes away by itself when
 * the connection is back (with a short "Back online" note). Anything typed in an
 * open panel stays there underneath.
 */
const OfflineScreen = () => {
  const online = useOnline();
  const [showBack, setShowBack] = useState(false);
  const wasOffline = useRef(!online);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      return;
    }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    setShowBack(true);
    const t = window.setTimeout(() => setShowBack(false), 2500);
    return () => window.clearTimeout(t);
  }, [online]);

  if (online)
    return showBack ? (
      <div
        role="status"
        className="fixed inset-x-0 top-[max(12px,env(safe-area-inset-top))] z-[100] flex justify-center px-4 animate-in fade-in slide-in-from-top-2 duration-200"
      >
        <span className="flex items-center gap-2 rounded-full bg-good px-4 py-2.5 text-[15px] font-bold text-white shadow-panel dark:text-[#0b0b12]">
          <Wifi size={18} strokeWidth={2.2} />
          Back online
        </span>
      </div>
    ) : null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="offline-title"
      aria-describedby="offline-text"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-page/95 p-6 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="flex w-full max-w-[400px] flex-col items-center gap-4 rounded-[32px] bg-card p-8 text-center shadow-panel">
        <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--warn)_14%,transparent)] text-warn">
          <WifiOff size={34} strokeWidth={2} />
        </div>
        <h2 id="offline-title" className="text-[26px] font-bold leading-tight">
          No internet
        </h2>
        <p id="offline-text" className="text-base text-muted-foreground">
          Daily Expense needs the internet to show and save your expenses. Turn on Wi-Fi or mobile data.
        </p>
        <p className="text-sm text-muted-foreground">This screen closes by itself when you are back online.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-1 h-[54px] w-full rounded-[18px] bg-inverse text-[17px] font-bold text-inverse-foreground"
        >
          Try again
        </button>
      </div>
    </div>
  );
};

export default OfflineScreen;
