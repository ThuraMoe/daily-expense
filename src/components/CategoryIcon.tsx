import { getCategoryMeta } from "@/utils/CategoryConfig";

interface CategoryIconProps {
  /** Category name from CategoryList.ts. */
  category: string;
  /** Tile size in px (36–44 in the design). */
  size?: number;
}

/**
 * CategoryIcon
 *
 * Rounded icon tile for a category: the category's icon in its color on a soft
 * background of the same color (about 10% in light mode, 20% in dark mode). The Forest
 * theme gives the tile a stronger look on glass (src/index.css, `data-cat-icon`).
 *
 * @param {CategoryIconProps} props
 */
const CategoryIcon = ({ category, size = 40 }: CategoryIconProps) => {
  const { color, Icon } = getCategoryMeta(category);
  return (
    <span
      aria-hidden="true"
      data-cat-icon
      className="flex flex-none items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.32),
        color,
        backgroundColor: `color-mix(in srgb, ${color} var(--tile-alpha), transparent)`,
      }}
    >
      <Icon size={Math.round(size * 0.5)} strokeWidth={1.8} />
    </span>
  );
};

export default CategoryIcon;
