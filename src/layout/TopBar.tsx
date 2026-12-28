import { Eye, EyeOff, Moon, Sun } from "lucide-react";

import { useMask } from "@/context/MaskContext";
import { useTheme } from "@/context/ThemeContext";
import { usePanels } from "@/context/PanelContext";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import Tip from "@/components/Tip";

interface TopBarProps {
  /** Page title (web h1, and phone h1 unless hidden). */
  title: string;
  /** Shown in place of the title on web, e.g. a search box. */
  webLeft?: React.ReactNode;
  /** Date control or other controls, beside the title on web and under it on phone. */
  controls?: React.ReactNode;
  /** Shown before the title on phone, e.g. a back button or the avatar. */
  phoneLeading?: React.ReactNode;
  /** Hide the title on phone (the page shows its own heading). */
  hideTitleOnPhone?: boolean;
  /** Date (YYYY-MM-DD) the Add expense button opens the panel on. */
  addDate?: string;
  /** Hide the Add expense button on web (pages that have their own add button). */
  hideAddButton?: boolean;
  /** Hide the Hide amounts and Theme buttons (pages about settings, e.g. Themes & Color). */
  hideTools?: boolean;
}

/**
 * IconTool
 *
 * A square tool button for the top bar (Hide amounts, Theme).
 *
 * @param {string} label - Accessible name and tooltip.
 * @param {() => void} onClick - Click handler.
 * @param {React.ReactNode} children - The icon.
 * @param {string} className - Size classes for web or phone.
 */
const IconTool = ({
  label,
  onClick,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className: string;
}) => (
  <Tip label={label}>
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`flex shrink-0 items-center justify-center bg-card text-foreground transition-colors hover:bg-card/70 ${className}`}
    >
      {children}
    </button>
  </Tip>
);

/**
 * TopBar
 *
 * The bar at the top of each page. Web: title (or search), controls, Hide amounts,
 * Theme and the blue Add expense button in one row. Phone: optional leading item,
 * title and the Hide amounts button, with controls on the next row. The title row is
 * marked `data-topbar-row` so theme decoration (Christmas bells) can find its free space.
 *
 * @param {TopBarProps} props
 */
const TopBar = ({
  title,
  webLeft,
  controls,
  phoneLeading,
  hideTitleOnPhone,
  addDate,
  hideAddButton,
  hideTools,
}: TopBarProps) => {
  const { masked, toggleMask } = useMask();
  const { theme, toggleTheme } = useTheme();
  const { openAddExpense } = usePanels();
  const maskLabel = masked ? "Show amounts" : "Hide amounts";
  // Render only one layout, so controls (and their popovers) exist once.
  const isDesktop = useIsDesktop();

  if (isDesktop)
    return (
      // Below 1024px: title and buttons on the first row, controls on their own row under them.
      // From 1024px: title, controls (wrapping inside their space) and buttons in one row.
      // The buttons always stay at the top right. Controls render once (order only moves them).
      <div data-topbar-row className="flex flex-wrap items-start gap-2.5 lg:flex-nowrap lg:gap-3">
        <div
          className={`order-1 flex min-h-[56px] min-w-0 flex-1 items-center ${webLeft ? "" : "lg:flex-none"}`}
        >
          {webLeft ?? (
            <h1 className="mr-2 text-[32px] font-bold leading-tight tracking-[-0.5px] text-title lg:text-[34px]">
              {title}
            </h1>
          )}
        </div>
        {controls && (
          <div className="order-3 flex w-full min-w-0 flex-wrap items-center gap-2.5 lg:order-2 lg:min-h-[56px] lg:w-auto lg:flex-1 lg:gap-3">
            {controls}
          </div>
        )}
        <div className="order-2 ml-auto flex flex-none items-center gap-2.5 lg:order-3 lg:gap-3">
          {!hideTools && (
          <>
          <IconTool
            label={maskLabel}
            onClick={toggleMask}
            className="h-[56px] w-[56px] rounded-[20px]"
          >
            {masked ? (
              <EyeOff size={22} strokeWidth={1.8} />
            ) : (
              <Eye size={22} strokeWidth={1.8} />
            )}
          </IconTool>
          <IconTool
            label={theme === "dark" ? "Light mode" : "Dark mode"}
            onClick={toggleTheme}
            className="h-[56px] w-[56px] rounded-[20px]"
          >
            {theme === "dark" ? (
              <Sun size={22} strokeWidth={1.8} />
            ) : (
              <Moon size={22} strokeWidth={1.8} />
            )}
          </IconTool>
          </>
          )}
          {!hideAddButton && (
            <button
              type="button"
              onClick={() => openAddExpense(addDate)}
              data-glossy
              className="h-[56px] rounded-[20px] bg-blue px-7 text-[17px] font-bold text-white transition-opacity hover:opacity-90"
            >
              Add expense
            </button>
          )}
        </div>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <div data-topbar-row className="flex items-center gap-2.5">
        {phoneLeading}
        {!hideTitleOnPhone && (
          <h1 className="min-w-0 flex-1 truncate text-[28px] font-bold tracking-[-0.5px] text-title">
            {title}
          </h1>
        )}
        {hideTitleOnPhone && <div className="flex-1" />}
        {!hideTools && (
        <>
        <IconTool
          label={maskLabel}
          onClick={toggleMask}
          className="h-11 w-11 rounded-2xl"
        >
          {masked ? (
            <EyeOff size={20} strokeWidth={1.8} />
          ) : (
            <Eye size={20} strokeWidth={1.8} />
          )}
        </IconTool>
        {/* Theme button: always shown on phone so dark mode is one tap away. */}
        <IconTool
          label={theme === "dark" ? "Light mode" : "Dark mode"}
          onClick={toggleTheme}
          className="h-11 w-11 rounded-2xl"
        >
          {theme === "dark" ? (
            <Sun size={20} strokeWidth={1.8} />
          ) : (
            <Moon size={20} strokeWidth={1.8} />
          )}
        </IconTool>
        </>
        )}
      </div>
      {controls}
    </div>
  );
};

export default TopBar;
