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
import { useEffect, useState, type CSSProperties } from "react";
import { NavLink, Outlet, useLocation, useSearchParams } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { useAppearance } from "@/context/AppearanceContext";
import { useSwipe } from "@/hooks/useSwipe";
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

/** How often (ms) the phone Add button gives its small shake, a hint that it can be swiped. */
const ADD_SHAKE_EVERY = 30_000;

/**
 * SwipeAddButton
 *
 * The big phone button above the tab bar, as a stack of two: "Add expense" in front and
 * "Add income" behind it, a little narrower, tilted a few degrees and darker, so it shows at
 * the top left and the bottom right (or the other way round). Two small dots under it show
 * which one is in front.
 * A left or right swipe swaps them: the whole front button follows the finger, and the new
 * one slides in. A tap opens the one in front. Every 30 seconds the front button (only)
 * gives a small shake as a hint that it can be swiped (not when the phone asks for reduced
 * motion or Animations is off). The choice is not remembered: each page starts on its own
 * (Add income on Income, Add expense elsewhere). Each theme keeps its own button looks.
 *
 * @param {"expense" | "income"} start - The button in front when the page opens.
 * @param {string} expenseLabel - "Add expense", or "Add expense to <day>" on a History day.
 * @param {() => void} onExpense - Opens the add expense panel.
 * @param {() => void} onIncome - Opens the add income panel.
 */
const SwipeAddButton = ({
  start,
  expenseLabel,
  onExpense,
  onIncome,
}: {
  start: "expense" | "income";
  expenseLabel: string;
  onExpense: () => void;
  onIncome: () => void;
}) => {
  const [mode, setMode] = useState<"expense" | "income">(start);
  const { motion } = useAppearance();
  const [shake, setShake] = useState(false);
  const swipe = useSwipe(() => setMode((m) => (m === "expense" ? "income" : "expense")));

  // The swipe hint: a short shake every 30 seconds.
  useEffect(() => {
    if (!motion) return;
    let off = 0;
    const timer = window.setInterval(() => {
      setShake(true);
      off = window.setTimeout(() => setShake(false), 700);
    }, ADD_SHAKE_EVERY);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(off);
    };
  }, [motion]);

  const other = mode === "expense" ? "income" : "expense";
  // Each kind keeps the colors it had as its own button: expense = theme blue, income = selected.
  const look = (m: "expense" | "income") =>
    m === "expense" ? "bg-blue text-white" : "bg-selected text-selected-foreground";
  const label = mode === "expense" ? expenseLabel : "Add income";
  // The whole front button follows the finger, turning a little like a card pulled off a stack;
  // after a swipe the new front button slides in from that side.
  const cardStyle: CSSProperties = {
    transform: swipe.offset ? `translateX(${swipe.offset}px) rotate(${swipe.offset / 30}deg)` : undefined,
    transition: swipe.animating ? "transform 240ms ease-out" : "none",
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative h-[60px] w-full">
        {/* The other button, behind: a little narrower, tilted a few degrees and a bit darker,
            so it shows at the top left and the bottom right of the front one. */}
        <div
          aria-hidden="true"
          data-glossy
          data-add-mode={other}
          className={`pointer-events-none absolute inset-x-[3%] inset-y-[2px] origin-center rotate-[3deg] rounded-[20px] brightness-[.82] ${look(other)}`}
        />
        {/* Only the front button shakes; the back one stays still. */}
        <div className={`relative ${shake ? "add-shake" : ""}`}>
          <button
            type="button"
            {...swipe.bind}
            style={cardStyle}
            onClick={mode === "expense" ? onExpense : onIncome}
            data-glossy
            data-add-mode={mode}
            {...{ "aria-description": `Swipe sideways for ${mode === "expense" ? "Add income" : "Add expense"}` }}
            className={`xm-host relative flex h-[60px] w-full touch-pan-y select-none items-center justify-center rounded-[20px] text-lg font-bold ${look(mode)}`}
          >
            {/* A thin light rim and a top highlight, so the front button reads as the top card. */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22),inset_0_1px_0_rgba(255,255,255,0.3)]" />
            {mode === "income" && <SnowCap side="left" rise={0.7} seed={5} />}
            {/* New Year: a small sparkle left and right of the label (nothing in other themes). */}
            <NySpark size={40} seed={21} onButton className="absolute left-[5%] top-1/2 -translate-y-1/2" />
            <NySpark size={40} seed={33} onButton className="absolute right-[5%] top-1/2 -translate-y-1/2" />
            <span className="relative">{label}</span>
          </button>
        </div>
      </div>
      {/* Two small dots: which of the two is in front (expense first). */}
      <div aria-hidden="true" className="flex gap-1">
        {(["expense", "income"] as const).map((m) => (
          <span key={m} className={`h-1 w-1 rounded-full ${m === mode ? "bg-foreground" : "bg-muted-foreground/40"}`} />
        ))}
      </div>
    </div>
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
    <div data-bottom-bar className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col gap-3 px-[18px] pb-[max(10px,env(safe-area-inset-bottom))] pt-3 md:hidden [&>*]:pointer-events-auto">
      {showAdd && (
        <SwipeAddButton
          key={pathname}
          start={isIncome ? "income" : "expense"}
          expenseLabel={dayDate ? `Add expense to ${formatDay(dayDate, "short")}` : "Add expense"}
          onExpense={() => openAddExpense(dayDate)}
          onIncome={openAddIncome}
        />
      )}
      {/* The menu floats on its own as a round-cornered bar, apart from the Add button. */}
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
    ? "pb-[calc(160px+env(safe-area-inset-bottom))]"
    : "pb-[calc(88px+env(safe-area-inset-bottom))]";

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
