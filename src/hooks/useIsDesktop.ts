import { useEffect, useState } from "react";

const QUERY = "(min-width: 768px)";

/**
 * useIsDesktop
 *
 * True when the screen is at least 768px wide (the web layout), false on phones.
 * Updates when the window is resized or the phone is turned.
 *
 * @returns {boolean} Whether the web layout is showing.
 */
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}
