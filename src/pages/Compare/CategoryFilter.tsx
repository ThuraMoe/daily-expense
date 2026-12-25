import type { Ref } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

import { getCategoryMeta } from "@/utils/CategoryConfig";

/**
 * CategoryFilterButton
 *
 * The "Filter" button in the By category heading on Compare. It opens and closes the
 * category chips below the heading. While some categories are chosen it turns dark
 * (inverse) and shows how many, e.g. "Filter · 2", so the user can see the list is filtered
 * even when the chips are closed.
 *
 * @param {boolean} open - Whether the chip panel is showing.
 * @param {number} count - How many categories are chosen (0 = all).
 * @param {string} panelId - Id of the chip panel, for aria-controls.
 * @param {boolean} inCard - True when drawn on a card (uses the panel color), false on the page.
 * @param {Ref<HTMLButtonElement>} buttonRef - Ref so focus can return here after Escape.
 * @param {() => void} onToggle - Called when the button is pressed.
 */
export const CategoryFilterButton = ({
  open,
  count,
  panelId,
  inCard,
  buttonRef,
  onToggle,
}: {
  open: boolean;
  count: number;
  panelId: string;
  inCard: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
  onToggle: () => void;
}) => {
  const filtered = count > 0;
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={filtered ? `Filter categories, ${count} chosen` : "Filter categories"}
      onClick={onToggle}
      className={`flex h-10 flex-none items-center gap-1.5 whitespace-nowrap rounded-full pl-3 pr-2.5 text-sm font-semibold transition-colors md:h-9 ${
        filtered ? "bg-selected text-selected-foreground" : inCard ? "bg-panel text-foreground" : "bg-card text-foreground"
      }`}
    >
      <SlidersHorizontal size={16} strokeWidth={2} />
      {filtered ? `Filter · ${count}` : "Filter"}
      <ChevronDown size={16} strokeWidth={2} className={`transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
  );
};

/**
 * CategoryFilterPanel
 *
 * The category chips under the By category heading on Compare: "All" first, then every
 * category that has spending in the chosen months and currency. The chips wrap onto as
 * many lines as needed (never a sideways scroll), so all of them fit on phone and PC.
 * Tapping a chip adds it to or removes it from the choice; "All" clears the choice.
 *
 * @param {string} id - Element id (the button's aria-controls points here).
 * @param {string[]} categories - Categories to offer, in list order.
 * @param {string[]} selected - Chosen categories; empty means all.
 * @param {boolean} inCard - True when drawn on a card, false on the page background.
 * @param {(next: string[]) => void} onChange - Called with the new choice.
 */
export const CategoryFilterPanel = ({
  id,
  categories,
  selected,
  inCard,
  onChange,
}: {
  id: string;
  categories: string[];
  selected: string[];
  inCard: boolean;
  onChange: (next: string[]) => void;
}) => {
  // Chip look: dark when chosen; a little less room on the left when an icon leads.
  const chipClass = (on: boolean, icon = false) =>
    `flex h-[42px] items-center gap-1.5 whitespace-nowrap rounded-full text-sm font-semibold transition-colors md:h-9 ${
      icon ? "pl-2.5 pr-3.5 md:pr-3" : "px-3.5 md:px-3"
    } ${
      on ? "bg-selected text-selected-foreground" : "bg-panel text-foreground"
    }`;

  // Adds the category to the choice, or removes it when already chosen; keeps list order.
  const toggle = (cat: string) => {
    const next = selected.includes(cat) ? selected.filter((c) => c !== cat) : [...selected, cat];
    onChange(categories.filter((c) => next.includes(c)));
  };

  return (
    <div
      id={id}
      role="group"
      aria-label="Show categories"
      className={`mt-2 flex flex-wrap gap-2 ${inCard ? "pb-1" : "rounded-[22px] bg-card p-3"}`}
    >
      <button type="button" aria-pressed={selected.length === 0} onClick={() => onChange([])} className={chipClass(selected.length === 0)}>
        All
      </button>
      {categories.map((cat) => {
        const on = selected.includes(cat);
        const { color, Icon } = getCategoryMeta(cat);
        return (
          <button key={cat} type="button" aria-pressed={on} onClick={() => toggle(cat)} className={chipClass(on, true)}>
            <Icon size={18} strokeWidth={1.8} aria-hidden="true" style={{ color: on ? "currentColor" : color }} />
            {cat}
          </button>
        );
      })}
    </div>
  );
};
