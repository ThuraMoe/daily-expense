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
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { NavLink, Outlet, useLocation, useSearchParams } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { useAppearance } from "@/context/AppearanceContext";
import { PanelProvider, usePanels } from "@/context/PanelContext";
import DemoBar from "@/demo/DemoBar";
import PanelHost from "@/layout/PanelHost";
import { formatDay } from "@/utils/period";
import appIcon from "@/assets/app-icon.svg";
import Tip from "@/components/Tip";
import { FallingSnow, SnowCap, TopScene } from "@/components/theme/Christmas";
import { ForestScene } from "@/components/theme/Forest";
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

/** Spring-like easing for the stack moves. */
const STACK_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** Where each card rests: in front, or behind (a little smaller and tilted, peeking out). */
const STACK_REST = {
  front: "translate3d(0, 0, 0) rotate(0deg) scale(1)",
  back: "translate3d(0, 0, 0) rotate(3deg) scale(0.94, 0.93)",
};
/** A swipe counts past this distance (px), or at this speed (px per ms). */
const STACK_SWIPE_DISTANCE = 50;
const STACK_SWIPE_SPEED = 0.45;

/**
 * SwipeAddButton
 *
 * The big phone button above the tab bar, as a stack of two cards: "Add expense" in front and
 * "Add income" behind it, a little smaller, tilted 3° and dimmed, so it shows at the top left
 * and the bottom right (or the other way round). Two small dots under it show which one is in
 * front.
 * A left or right swipe shuffles the stack like a deck of cards: the front card follows the
 * finger 1:1, flies out to that side and tucks in behind, while the back card comes forward.
 * The moves are transform and opacity only, set straight on the cards (no re-render while
 * the finger moves), with a spring-like ease. A short or slow drag springs back. A tap opens
 * the one in front. Every 30 seconds the front card (only) gives a small shake as a hint that
 * it can be swiped. Reduced motion or Animations off: no shake and the cards swap at once.
 * The choice is not remembered: each page starts on its own (Add income on Income, Add
 * expense elsewhere). Each theme keeps its own button looks.
 *
 * @param {"expense" | "income"} start - The card in front when the page opens.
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
  const cards = useRef<Record<"expense" | "income", HTMLButtonElement | null>>({ expense: null, income: null });
  const drag = useRef<{ x: number; y: number; t: number; dx: number; vx: number; lock?: "h" | "v" } | null>(null);
  const frame = useRef(0);
  const busy = useRef(false);
  const swiped = useRef(false);

  // The swipe hint: a short shake every 30 seconds.
  useEffect(() => {
    if (!motion) return;
    let off = 0;
    const timer = window.setInterval(() => {
      if (drag.current || busy.current) return;
      setShake(true);
      off = window.setTimeout(() => setShake(false), 700);
    }, ADD_SHAKE_EVERY);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(off);
    };
  }, [motion]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const other = mode === "expense" ? "income" : "expense";
  const calm = () =>
    !motion || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const move = (el: HTMLElement, transform: string, ms: number) => {
    el.style.transition = ms ? `transform ${ms}ms ${STACK_EASE}` : "none";
    el.style.transform = transform;
  };

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    swiped.current = false;
    if (e.pointerType !== "touch" || busy.current) return;
    drag.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, vx: 0 };
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      d.lock = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
      if (d.lock === "h") {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        setShake(false);
      }
    }
    if (d.lock !== "h") return;
    const dt = Math.max(1, e.timeStamp - d.t);
    d.vx = 0.8 * ((dx - d.dx) / dt) + 0.2 * d.vx;
    d.dx = dx;
    d.t = e.timeStamp;
    const el = e.currentTarget;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() =>
      move(el, `translate3d(${d.dx}px, 0, 0) rotate(${d.dx / 28}deg)`, 0),
    );
  };
  const onPointerEnd = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.lock !== "h") return;
    swiped.current = true;
    cancelAnimationFrame(frame.current);
    const el = e.currentTarget;
    const past = Math.abs(d.dx) > STACK_SWIPE_DISTANCE || Math.abs(d.vx) > STACK_SWIPE_SPEED;
    if (!past || e.type === "pointercancel") {
      move(el, STACK_REST.front, 320);
      return;
    }
    const side = (d.vx !== 0 ? Math.sign(d.vx) : Math.sign(d.dx)) || 1;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(8);
    if (calm()) {
      move(el, STACK_REST.back, 0);
      const next = cards.current[other];
      if (next) move(next, STACK_REST.front, 0);
      setMode(other);
      return;
    }
    // Out to the side (quicker when flicked), then tuck in behind while the other comes forward.
    busy.current = true;
    const out = Math.round(Math.max(150, Math.min(240, 240 - Math.abs(d.vx) * 60)));
    move(el, `translate3d(${side * el.offsetWidth * 0.62}px, -6px, 0) rotate(${side * 9}deg)`, out);
    window.setTimeout(() => {
      setMode(other);
      move(el, STACK_REST.back, 360);
      const next = cards.current[other];
      if (next) move(next, STACK_REST.front, 360);
      window.setTimeout(() => (busy.current = false), 360);
    }, out - 30);
  };
  // The browser still sends a click after a swipe; drop it so no panel opens.
  const onClickCapture = (e: MouseEvent) => {
    if (swiped.current) {
      e.preventDefault();
      e.stopPropagation();
      swiped.current = false;
    }
  };

  // Each kind keeps the colors it had as its own button: expense = theme blue, income = selected.
  const look = (m: "expense" | "income") =>
    m === "expense" ? "bg-blue text-white" : "bg-selected text-selected-foreground";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative h-[60px] w-full">
        {(["expense", "income"] as const).map((kind) => {
          const front = kind === mode;
          return (
            <button
              key={kind}
              ref={(el) => {
                cards.current[kind] = el;
              }}
              type="button"
              tabIndex={front ? 0 : -1}
              aria-hidden={front ? undefined : true}
              onPointerDown={front ? onPointerDown : undefined}
              onPointerMove={front ? onPointerMove : undefined}
              onPointerUp={front ? onPointerEnd : undefined}
              onPointerCancel={front ? onPointerEnd : undefined}
              onClickCapture={onClickCapture}
              onClick={front ? (kind === "expense" ? onExpense : onIncome) : undefined}
              data-glossy
              data-add-mode={kind}
              {...(front
                ? { "aria-description": `Swipe sideways for ${kind === "expense" ? "Add income" : "Add expense"}` }
                : {})}
              style={{ transform: STACK_REST[front ? "front" : "back"], willChange: "transform" }}
              className={`xm-host absolute inset-0 flex h-[60px] w-full origin-center touch-pan-y select-none items-center justify-center rounded-[20px] text-lg font-bold ${
                front ? `z-[2] ${shake ? "add-shake" : ""}` : "pointer-events-none z-[1]"
              } ${look(kind)}`}
            >
              {/* A thin light rim and a top highlight, so the front card reads as the top one. */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22),inset_0_1px_0_rgba(255,255,255,0.3)]" />
              {kind === "income" && front && <SnowCap side="left" rise={0.7} seed={5} />}
              {/* New Year: a small sparkle left and right of the label (nothing in other themes). */}
              <NySpark size={40} seed={21} onButton className="absolute left-[5%] top-1/2 -translate-y-1/2" />
              <NySpark size={40} seed={33} onButton className="absolute right-[5%] top-1/2 -translate-y-1/2" />
              <span className="relative">{kind === "expense" ? expenseLabel : "Add income"}</span>
              {/* The card behind is dimmed with a dark layer (opacity only, so it stays smooth). */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[inherit] bg-black"
                style={{ opacity: front ? 0 : 0.18, transition: `opacity 360ms ${STACK_EASE}` }}
              />
            </button>
          );
        })}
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
    <div data-bottom-bar className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col gap-3 overflow-x-clip px-[18px] pb-[max(10px,env(safe-area-inset-bottom))] pt-3 md:hidden [&>*]:pointer-events-auto">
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
        <ForestScene variant={pathname === "/" ? "home" : "page"} routeKey={pathname} />
        <FallingSnow />
        <DemoBar />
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
