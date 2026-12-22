import { useEffect, useState } from "react";

/**
 * useOnline
 *
 * True while the browser says it has a network connection. Updates when the
 * phone or PC goes offline or comes back.
 *
 * @returns {boolean} Whether the device is online.
 */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}
