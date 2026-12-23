import type { ReactElement, ReactNode } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";

interface TipProps {
  /** What the tooltip says. Nothing is shown when empty. */
  label: ReactNode;
  /** The one element it belongs to (a button, a link, a span). */
  children: ReactElement;
  /** Side to open on; it moves to another side when there is no room. */
  side?: "top" | "right" | "bottom" | "left";
}

/**
 * Tip
 *
 * The app's tooltip, in place of the browser's grey title box: a dark pill (white in
 * dark mode) like the chart tooltip, 13px bold. Opens after a short hover or on
 * keyboard focus, moves to stay on screen, and is read by screen readers. Touch does
 * not open it, so phones show no tooltips (as before).
 *
 * @param {TipProps} props
 */
const Tip = ({ label, children, side = "bottom" }: TipProps) => {
  if (label === null || label === undefined || label === "" || label === false) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={side}
          sideOffset={8}
          collisionPadding={10}
          className="z-[70] max-w-[260px] rounded-[14px] bg-inverse px-3 py-1.5 text-[13px] font-semibold leading-snug text-inverse-foreground shadow-panel data-[state=delayed-open]:animate-[tip-in_120ms_ease-out]"
        >
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
};

/**
 * TipProvider
 *
 * Shared timing for every Tip: opens after 300ms; moving straight to another one
 * opens it at once. Wraps the whole app.
 *
 * @param {{ children: ReactNode }} props
 */
export const TipProvider = ({ children }: { children: ReactNode }) => (
  <Tooltip.Provider delayDuration={300} skipDelayDuration={200}>
    {children}
  </Tooltip.Provider>
);

export default Tip;
