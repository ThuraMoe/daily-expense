import { Children, Fragment, type ReactNode } from "react";
import { Asterisk } from "lucide-react";

import { useMask } from "@/context/MaskContext";

interface MaskedAmountProps {
  children: React.ReactNode;
  className?: string;
}

/** Digits with their separators, e.g. "1,800.00" — the part of an amount that gets hidden. */
const NUMBER = /\d[\d,.]*/g;

/**
 * Stars
 *
 * Four stars shown in place of a hidden number. They are drawn as icons sized to the
 * text, so they sit centered on the line next to the currency sign (a typed "*" sits
 * near the top of the line instead).
 */
const Stars = () => (
  <span
    aria-label="hidden amount"
    className="inline-flex translate-y-[-0.04em] items-center align-middle"
    style={{ gap: "0", marginLeft: "0.04em" }}
  >
    {[0, 1, 2, 3].map((i) => (
      <Asterisk key={i} aria-hidden="true" strokeWidth={3} style={{ width: "0.7em", height: "0.7em", margin: "0 -0.04em" }} />
    ))}
  </span>
);

/**
 * maskText
 *
 * Replaces every number in a text with four stars and keeps the rest, so currency
 * signs and words stay readable: "$923.00 left" → "$**** left". The star count is
 * always four, so the length gives nothing away.
 *
 * @param {string} text - Text that holds one or more amounts.
 * @returns {ReactNode} The text with numbers swapped for stars.
 */
export function maskText(text: string): ReactNode {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(NUMBER)) {
    const at = m.index ?? 0;
    if (at > last) parts.push(text.slice(last, at));
    parts.push(<Stars key={at} />);
    last = at + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/**
 * MaskedAmount
 *
 * Wraps a currency amount. When the global mask toggle is on, the numbers are shown
 * as stars ("$****", "Ks****") and the currency sign and any words stay. Reads the
 * masked state from MaskContext.
 *
 * @param {MaskedAmountProps} props
 */
const MaskedAmount = ({ children, className = "" }: MaskedAmountProps) => {
  const { masked } = useMask();
  if (!masked) return <span className={className || undefined}>{children}</span>;
  return (
    <span className={`select-none whitespace-nowrap ${className}`.trim()}>
      {Children.map(children, (child, i) =>
        typeof child === "string" || typeof child === "number" ? (
          <Fragment key={i}>{maskText(String(child))}</Fragment>
        ) : (
          child
        ),
      )}
    </span>
  );
};

export default MaskedAmount;
