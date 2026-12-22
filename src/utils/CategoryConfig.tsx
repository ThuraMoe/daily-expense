import type { LucideIcon } from "lucide-react";
import {
  Baby,
  Building2,
  Fuel,
  GraduationCap,
  PawPrint,
  Shirt,
  Cookie,
  Clapperboard,
  HeartPulse,
  Home,
  Motorbike,
  Plane,
  Receipt,
  ShoppingBasket,
  Sparkles,
  Tag,
  UsersRound,
  Soup,
  Coffee,
} from "lucide-react";

export interface CategoryMeta {
  /** Hex color used for icons, inline styles, and chart palettes. */
  color: string;
  /** Lucide icon component — render at the size needed by the caller. */
  Icon: LucideIcon;
}

const CATEGORY_CONFIG: Record<string, CategoryMeta> = {
  "Groceries":     { color: "#8b5cf6", Icon: ShoppingBasket },
  "Dining Out":    { color: "#f97316", Icon: Soup },
  "Snacks":        { color: "#facc15", Icon: Cookie },
  "Drink":         { color: "#3b82f6", Icon: Coffee },
  "Transport":     { color: "#22c55e", Icon: Motorbike },
  "Entertainment": { color: "#ec4899", Icon: Clapperboard },
  "Bill":          { color: "#ef4444", Icon: Receipt },
  "Personal Care": { color: "#14b8a6", Icon: Sparkles },
  "Healthcare":    { color: "#10b981", Icon: HeartPulse },
  "Family":        { color: "#6366f1", Icon: Home },
  "Friends":       { color: "#f43f5e", Icon: UsersRound },
  "Trip":          { color: "#06b6d4", Icon: Plane },
  "Clothing":      { color: "#c026d3", Icon: Shirt },
  "Education":     { color: "#0284c7", Icon: GraduationCap },
  "Baby":          { color: "#f472b6", Icon: Baby },
  "Pet":           { color: "#d97706", Icon: PawPrint },
  "Housing":       { color: "#92400e", Icon: Building2 },
  "My Vehicle":    { color: "#65a30d", Icon: Fuel },
  "Others":        { color: "#9ca3af", Icon: Tag },
};

const FALLBACK: CategoryMeta = { color: "#9ca3af", Icon: Tag };

/**
 * getCategoryMeta
 *
 * Returns the color and icon for a given category name.
 * Falls back to a neutral gray Tag icon for unknown categories.
 *
 * @param {string} category - Category name from CategoryList.ts.
 * @returns {CategoryMeta} Object with hex color and LucideIcon component.
 */
export function getCategoryMeta(category: string): CategoryMeta {
  return CATEGORY_CONFIG[category] ?? FALLBACK;
}

/**
 * getCategoryColor
 *
 * Returns the hex color string for a category. Suitable for inline styles
 * and chart palette arrays (e.g. Nivo).
 *
 * @param {string} category - Category name.
 * @returns {string} Hex color string.
 */
export function getCategoryColor(category: string): string {
  return getCategoryMeta(category).color;
}

/**
 * getCategoryIcon
 *
 * Returns the LucideIcon component for a category.
 * Render it at the size required by the caller: <Icon size={14} />.
 *
 * @param {string} category - Category name.
 * @returns {LucideIcon} Lucide icon component.
 */
export function getCategoryIcon(category: string): LucideIcon {
  return getCategoryMeta(category).Icon;
}

export { CATEGORY_CONFIG };

/** Ctrl+letter shortcuts for picking a category in the add panel (letter → category). */
export const CATEGORY_SHORTCUTS: Record<string, string> = {
  g: "Groceries",
  d: "Dining Out",
  s: "Snacks",
  k: "Drink",
  q: "Transport",
  e: "Entertainment",
  b: "Bill",
  l: "Personal Care",
  h: "Healthcare",
  m: "Family",
  j: "Friends",
  i: "Trip",
  y: "Clothing",
  u: "Education",
  a: "Baby",
  p: "Pet",
  r: "Housing",
  f: "My Vehicle",
  o: "Others",
};

/**
 * getShortcutLetter
 *
 * Returns the uppercase shortcut letter for a category (shown on chips), or "".
 *
 * @param {string} category - Category name.
 * @returns {string} The letter, e.g. "G" for Groceries.
 */
export function getShortcutLetter(category: string): string {
  const entry = Object.entries(CATEGORY_SHORTCUTS).find(([, name]) => name === category);
  return entry ? entry[0].toUpperCase() : "";
}
