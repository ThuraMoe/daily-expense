import {
  ChartNoAxesColumn,
  CreditCard,
  House,
  List,
  Settings,
  Sparkles,
  User,
  type LucideIcon,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useSearchParams } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { PanelProvider, usePanels } from "@/context/PanelContext";
import PanelHost from "@/layout/PanelHost";
import { formatDay } from "@/utils/period";
import appIcon from "@/assets/app-icon.svg";
import Tip from "@/components/Tip";
import { FallingSnow, SnowCap, TopScene } from "@/components/theme/Christmas";
import { NewYearScene, NySpark } from "@/components/theme/NewYear";

interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  /** Extra text shown in the tooltip, e.g. "Coming soon". */
  note?: string;
}

/** Web icon rail items, top to bottom. */
const RAIL_ITEMS: NavItem[] = [
  { label: "Dashboard", path: "/", icon: House },
  { label: "History", path: "/history", icon: List },
  { label: "Income", path: "/income", icon: CreditCard },
  { label: "Compare", path: "/compare", icon: ChartNoAxesColumn },
  { label: "AI tips", path: "/analytics", icon: Sparkles, note: "Coming soon" },
  { label: "Settings", path: "/settings", icon: Settings },
];

/** Phone bottom tabs. Income and AI tips are reached from Me. */
const TAB_ITEMS: (NavItem & { match: string[] })[] = [
  { label: "Home", path: "/", icon: House, match: ["/", "/spending"] },
  { label: "History", path: "/history", icon: List, match: ["/history"] },
  { label: "Compare", path: "/compare", icon: ChartNoAxesColumn, match: ["/compare"] },
  { label: "Me", path: "/settings", icon: User, match: ["/settings", "/income", "/analytics"] },
];

/** Pages that show a big add button above the phone tab bar (Add income on /income). */
const PHONE_ADD_PAGES = ["/", "/history", "/income"];

/**
 * useUserInitial
 *
 * Returns the first letter of the signed-in user's name (or email) for the avatar.
 *
 * @returns {string} One uppercase letter.
 */
function useUserInitial(): string {
  const { currentUser } = useAuth() as unknown as {
    currentUser: { displayName?: string | null; email?: string | null } | null;
  };
  const label = currentUser?.displayName || currentUser?.email || "?";
  return label.trim().charAt(0).toUpperCase() || "?";
}

/**
 * NavRail
 *
 * Web icon-only menu rail: logo tile, page icons (selected = inverse), avatar at the bottom.
 */
const NavRail = () => {
  const initial = useUserInitial();
  return (
    <nav
      aria-label="Main"
      data-rail
      className="hidden w-24 flex-none flex-col items-center gap-3.5 rounded-[40px] bg-panel py-7 md:flex"
    >
      <img src={appIcon} alt="Daily Expense" width={48} height={48} className="mb-10 h-12 w-12 flex-none" />
      {RAIL_ITEMS.map((item) => (
        <Tip key={item.path} label={item.note ? `${item.label} — ${item.note}` : item.label} side="right">
          <NavLink
            to={item.path}
            end={item.path === "/"}
            aria-label={item.note ? `${item.label} (${item.note})` : item.label}
            // A plain string (not a function): Tip's trigger merges className as text.
            // NavLink marks the open page with aria-current="page".
            className="flex h-14 w-14 items-center justify-center rounded-[18px] text-foreground transition-colors hover:bg-card aria-[current=page]:bg-selected aria-[current=page]:text-selected-foreground"
          >
            <item.icon size={24} strokeWidth={1.7} />
          </NavLink>
        </Tip>
      ))}
      <div className="flex-1" />
      <Tip label="Your account" side="right">
        <NavLink
          to="/settings"
          aria-label="Your account"
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-avatar font-bold text-avatar-foreground"
        >
          {initial}
        </NavLink>
      </Tip>
    </nav>
  );
};

/**
 * PhoneBottomBar
 *
 * Phone-only bar fixed at the bottom: the big Add expense button (on Home and
 * History) above a 4-item tab bar (Home, History, Compare, Me).
 */
const PhoneBottomBar = () => {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const { openAddExpense, openAddIncome } = usePanels();
  const showAdd = PHONE_ADD_PAGES.includes(pathname);
  const isIncome = pathname === "/income";
  // On a History day, add to that day.
  const dayDate =
    pathname === "/history" && params.get("mode") === "day" ? params.get("date") ?? undefined : undefined;

  return (
    <div data-bottom-bar className="fixed inset-x-0 bottom-0 z-30 flex flex-col gap-2 bg-bar px-[18px] pb-[max(6px,env(safe-area-inset-bottom))] pt-3 md:hidden">
      {isIncome && (
        <button
          type="button"
          onClick={openAddIncome}
          data-glossy
          className="xm-host h-[60px] rounded-[22px] bg-selected text-lg font-bold text-selected-foreground"
        >
          <SnowCap side="left" rise={0.7} seed={5} />
          Add income
        </button>
      )}
      {showAdd && !isIncome && (
        <button
          type="button"
          onClick={() => openAddExpense(dayDate)}
          data-glossy
          className="relative h-[60px] rounded-[22px] bg-blue text-lg font-bold text-white shadow-blue-button"
        >
          {/* New Year: a small sparkle left and right of the label (nothing in other themes). */}
          <NySpark size={40} seed={21} onButton className="absolute left-[6%] top-1/2 -translate-y-1/2" />
          <NySpark size={40} seed={33} onButton className="absolute right-[6%] top-1/2 -translate-y-1/2" />
          {dayDate ? `Add expense to ${formatDay(dayDate, "short")}` : "Add expense"}
        </button>
      )}
      <nav aria-label="Main" className="grid grid-cols-4">
        {TAB_ITEMS.map((item) => {
          const active = item.match.some((m) => (m === "/" ? pathname === "/" : pathname.startsWith(m)));
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              aria-current={active ? "page" : undefined}
              className={`flex h-[52px] flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                active ? "text-link" : "text-muted-foreground"
              }`}
            >
              <item.icon size={22} strokeWidth={1.8} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};

/**
 * ShellLayout
 *
 * The page frame inside the panel provider. Web: white page, icon rail on the left,
 * rounded grey main panel with a soft glow. Phone: glowing grey page with room
 * at the bottom for the fixed Add button and tab bar.
 */
const ShellLayout = () => {
  const { pathname } = useLocation();
  const phoneBottomSpace = PHONE_ADD_PAGES.includes(pathname)
    ? "pb-[calc(152px+env(safe-area-inset-bottom))]"
    : "pb-[calc(84px+env(safe-area-inset-bottom))]";

  return (
    <div className="min-h-dvh bg-glow-phone text-foreground md:flex md:h-dvh md:gap-6 md:bg-page md:bg-none md:p-6">
      <NavRail />
      <main
        data-shell
        className={`flex min-w-0 flex-col gap-4 px-4 pt-4 [&>*]:shrink-0 sm:px-[18px] md:flex-1 md:gap-6 md:overflow-y-auto md:rounded-[40px] md:bg-glow-main md:p-8 ${phoneBottomSpace}`}
      >
        <TopScene variant={pathname === "/" ? "home" : "page"} routeKey={pathname} />
        <NewYearScene variant={pathname === "/" ? "home" : "page"} routeKey={pathname} />
        <FallingSnow />
        <Outlet />
      </main>
      <PhoneBottomBar />
      <PanelHost />
    </div>
  );
};

/**
 * AppShell
 *
 * Main layout wrapper for all signed-in pages: web icon rail or phone bottom tabs,
 * the routed page, and the add/edit panels that any page can open.
 *
 * @returns {JSX.Element} The app shell layout.
 */
const AppShell = () => (
  <PanelProvider>
    <ShellLayout />
  </PanelProvider>
);

export default AppShell;
