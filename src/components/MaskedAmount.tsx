import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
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
 * maskChildren
 *
 * Masks the numbers in text children, also inside nested elements (an amount
 * wrapped in a <span> for a tooltip is hidden too). The title of a nested element
 * is dropped, so hovering never shows the amount.
 *
 * @param {ReactNode} children - What MaskedAmount wraps.
 * @returns {ReactNode} The same, with numbers swapped for stars.
 */
function maskChildren(children: ReactNode): ReactNode {
  return Children.map(children, (child, i) => {
    if (typeof child === "string" || typeof child === "number") return <Fragment key={i}>{maskText(String(child))}</Fragment>;
    if (isValidElement(child)) {
      const el = child as ReactElement<{ children?: ReactNode; title?: string }>;
      if (el.props.children === undefined) return el;
      return cloneElement(el, { title: undefined }, maskChildren(el.props.children));
    }
    return child;
  });
}

/**
 * MaskedAmount
 *
 * Wraps a currency amount. When the global mask toggle is on, the numbers are shown
 * as stars ("$****", "Ks****") and the currency sign and any words stay, also in
 * nested elements. Reads the masked state from MaskContext.
 *
 * @param {MaskedAmountProps} props
 */
const MaskedAmount = ({ children, className = "" }: MaskedAmountProps) => {
  const { masked } = useMask();
  if (!masked) return <span className={className || undefined}>{children}</span>;
  return (
    <span className={`select-none whitespace-nowrap ${className}`.trim()}>
      {maskChildren(children)}
    </span>
  );
};

export default MaskedAmount;
