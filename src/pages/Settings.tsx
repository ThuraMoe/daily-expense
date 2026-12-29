import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { Link } from "react-router-dom";
import { ChevronRight, X } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useMask } from "@/context/MaskContext";
import { useTheme, type ThemePreference } from "@/context/ThemeContext";
import { getAppAuth } from "@/firebaseConfig";
import { leaveDemo } from "@/demo/mode";
import TopBar from "@/layout/TopBar";
import ConfirmDialog from "@/components/ConfirmDialog";
import Switch from "@/components/Switch";
import LimitsSheet from "@/components/LimitsSheet";
import CurrenciesSheet from "@/components/CurrenciesSheet";
import { useCurrencies } from "@/context/CurrencyContext";
import MaskedAmount from "@/components/MaskedAmount";
import { useLimits } from "@/context/LimitsContext";
import { currencySymbol, formatMoney } from "@/utils/money";
import { todayKey } from "@/utils/period";
import { CATEGORY_SHORTCUTS } from "@/utils/CategoryConfig";
import { canInstall, isInstalled, onInstallChange, promptInstall } from "@/utils/install";
import { Garland, RowDeco, SantaHat, SnowCap } from "@/components/theme/Christmas";
import { FirSprays, ForestAnimal } from "@/components/theme/Forest";
import { useAppearance } from "@/context/AppearanceContext";
import { themeInfo } from "@/theme/appearance";

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "auto", label: "Auto" },
];

/**
 * Section
 *
 * A titled white card holding settings rows. `deco` goes after the rows (theme
 * decoration such as Christmas snow or a garland; it draws nothing in other themes).
 */
const Section = ({ title, children, deco }: { title?: string; children: React.ReactNode; deco?: React.ReactNode }) => (
  <div className="flex flex-col gap-1.5">
    {title && <span data-photo-chip className="pl-1.5 text-[13px] font-bold text-muted-foreground">{title}</span>}
    <div className="xm-host rounded-[24px] bg-card px-4">
      <FirSprays />
      <div className="[&>*:last-child]:border-b-0">{children}</div>
      {deco}
    </div>
  </div>
);

/**
 * Row
 *
 * One settings row: label on the left, value / control on the right, divider under it.
 * Renders as a link, a button or a plain row. In the Christmas theme about one row in
 * three gets a small snowflake or holly sprig in the free space (RowDeco).
 */
const Row = ({
  label,
  value,
  to,
  onClick,
  arrow,
  danger,
  children,
}: {
  label: string;
  value?: React.ReactNode;
  to?: string;
  onClick?: () => void;
  arrow?: boolean;
  danger?: boolean;
  children?: React.ReactNode;
}) => {
  const inner = (
    <>
      <span className={`flex-1 text-base font-semibold ${danger ? "text-warn" : "text-foreground"}`}>{label}</span>
      {value !== undefined && <span className="text-sm text-muted-foreground">{value}</span>}
      {children}
      {arrow && <ChevronRight size={18} className="text-muted-foreground" />}
      <RowDeco seed={`me-${label}`} density={0.34} />
    </>
  );
  const cls = "xm-host flex min-h-14 w-full items-center gap-3 border-b border-border py-2 text-left";
  if (to)
    return (
      <Link to={to} className={cls}>
        {inner}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls}>
        {inner}
      </button>
    );
  return <div className={cls}>{inner}</div>;
};

/**
 * Settings
 *
 * The "Me" page: profile, links to Income, Spending limits (opens a window) and Compare, theme (Light / Dark / Auto),
 * "Hide amounts when app opens", Add to home screen, keyboard shortcuts (PC) and Sign out.
 * In the demo: "Sample data" under the name, no Add to home screen, and "Sign in with
 * Google" and "Leave demo" in place of Sign out (both end the demo and clear its data).
 *
 * @returns {JSX.Element} The Me / Settings page.
 */
const Settings = () => {
  const { currentUser, isDemo } = useAuth() as unknown as {
    currentUser: { displayName?: string | null; email?: string | null; photoURL?: string | null } | null;
    isDemo: boolean;
  };
  const { preference, setPreference } = useTheme();
  const { active } = useAppearance();
  const shownTheme = themeInfo(active);
  const { maskOnOpen, setMaskOnOpen, masked } = useMask();
  const [installable, setInstallable] = useState(canInstall);
  const [installed] = useState(isInstalled);
  const [installHelp, setInstallHelp] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // Escape closes the keyboard shortcuts window.
  useEffect(() => {
    if (!shortcutsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShortcutsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcutsOpen]);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [limitsOpen, setLimitsOpen] = useState(false);
  const [currenciesOpen, setCurrenciesOpen] = useState(false);
  const { currencies } = useCurrencies();
  const { show: limitsShown, hasAny, resolve } = useLimits();

  // Row summary for this month: the first currency with a limit, e.g. "$20 a day · $600 a month".
  const thisMonth = todayKey().slice(0, 7);
  const monthLimits = (c: string) => ({ day: resolve(c, "day", thisMonth).value, month: resolve(c, "month", thisMonth).value });
  const limitCur = currencies.find((c) => monthLimits(c).day || monthLimits(c).month);
  const limitSummary = !hasAny ? (
    "Off"
  ) : !limitsShown ? (
    "Hidden"
  ) : !limitCur ? (
    "None this month"
  ) : (
    <span className="flex gap-1">
      {[
        monthLimits(limitCur).day && (
          <span key="d">
            <MaskedAmount>{formatMoney(monthLimits(limitCur).day!, limitCur)}</MaskedAmount> a day
          </span>
        ),
        monthLimits(limitCur).month && (
          <span key="m">
            <MaskedAmount>{formatMoney(monthLimits(limitCur).month!, limitCur)}</MaskedAmount> a month
          </span>
        ),
      ]
        .filter(Boolean)
        .flatMap((el, i) => (i ? [<span key={`s${i}`}>·</span>, el] : [el]))}
    </span>
  );

  useEffect(() => onInstallChange(() => setInstallable(canInstall())), []);

  const name = currentUser?.displayName || currentUser?.email || "You";
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  const installValue = installed ? "Installed" : installable ? "Install" : "How to";

  return (
    <>
      <TopBar title="Me" hideAddButton />

      <div className="flex flex-col gap-3.5 md:max-w-[640px]">
        <div className="xm-host flex items-center gap-3.5 rounded-[26px] bg-card p-4">
          <FirSprays />
          <ForestAnimal name="hedgehog" corners={["tr", "br"]} />
          <div className="xm-host flex h-14 w-14 flex-none items-center justify-center rounded-full bg-avatar-card text-[22px] font-bold text-avatar-foreground">
            {initial}
            <SantaHat />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[19px] font-bold">{name}</span>
            <span className="truncate text-[13px] text-muted-foreground">
              {isDemo
                ? "Sample data · nothing is saved"
                : currentUser?.email
                  ? `Signed in with Google · ${currentUser.email}`
                  : "Signed in with Google"}
            </span>
          </div>
          <SnowCap seed={11} />
        </div>

        <Section title="Money">
          <Row
            label="Currencies"
            value={currencies.map(currencySymbol).join(" · ")}
            arrow
            onClick={() => setCurrenciesOpen(true)}
          />
          <Row label="Income" to="/income" arrow />
          <Row label="Spending limits" value={limitSummary} arrow onClick={() => setLimitsOpen(true)} />
          <Row label="Compare months" to="/compare" arrow />
          <Row label="AI tips" value="Coming soon" to="/analytics" arrow />
        </Section>

        <Section title="Look" deco={<SnowCap seed={28} />}>
          <Row
            label="Themes & Color"
            to="/settings/themes"
            arrow
            value={
              <span className="flex items-center gap-1.5">
                <span className="flex" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: shownTheme.dots[0] }} />
                  <span className="-ml-[3px] h-2.5 w-2.5 rounded-full" style={{ background: shownTheme.dots[1] }} />
                </span>
                {shownTheme.name}
              </span>
            }
          />
          <Row label="Theme">
            <div role="radiogroup" aria-label="Theme" className="flex gap-0.5 rounded-[13px] bg-panel p-[3px]">
              {THEME_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={preference === o.value}
                  onClick={() => setPreference(o.value)}
                  className={`h-9 rounded-[10px] px-3 text-sm font-semibold ${
                    preference === o.value ? "bg-selected text-selected-foreground" : "text-foreground"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </Row>
          <Row label="Hide amounts when app opens">
            <Switch
              label="Hide amounts when app opens"
              on={maskOnOpen ?? masked}
              onChange={setMaskOnOpen}
            />
          </Row>
        </Section>

        <Section title="App" deco={<Garland />}>
          {/* Not offered in the demo: installing is for the real app. */}
          {!isDemo && (
          <Row
            label="Add to home screen"
            value={installValue}
            arrow={!installed}
            onClick={
              installed
                ? undefined
                : async () => {
                    if (installable) await promptInstall();
                    else setInstallHelp(true);
                  }
            }
          />
          )}
          <Row label="Keyboard shortcuts (PC)" arrow onClick={() => setShortcutsOpen(true)} />
        </Section>

        <Section deco={<ForestAnimal name="raccoon" />}>
          {isDemo ? (
            <>
              <Row label="Sign in with Google" onClick={leaveDemo} arrow />
              <Row label="Leave demo" danger onClick={() => setConfirmSignOut(true)} />
            </>
          ) : (
            <Row label="Sign out" danger onClick={() => setConfirmSignOut(true)} />
          )}
        </Section>
      </div>

      {/* Keyboard shortcuts */}
      {shortcutsOpen && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center">
          <button
            type="button"
            aria-label="Close"
            data-dim
            className="absolute inset-0 bg-[#0b0b12]/45"
            onClick={() => setShortcutsOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            className="relative flex max-h-[85dvh] w-full flex-col gap-3 overflow-y-auto rounded-t-[30px] bg-card p-6 md:w-[440px] md:rounded-[30px]"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-bold">Keyboard shortcuts</h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShortcutsOpen(false)}
                data-frost
                className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-foreground"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">In the Add expense panel:</p>
            <ul className="flex flex-col">
              <li className="flex items-center justify-between border-b border-border py-2.5 text-[15px]">
                <span>Save</span>
                <kbd className="rounded-md bg-panel px-2 py-1 text-xs font-bold">Enter</kbd>
              </li>
              <li className="flex items-center justify-between border-b border-border py-2.5 text-[15px]">
                <span>Close</span>
                <kbd className="rounded-md bg-panel px-2 py-1 text-xs font-bold">Esc</kbd>
              </li>
              {Object.entries(CATEGORY_SHORTCUTS).map(([key, cat]) => (
                <li key={key} className="flex items-center justify-between border-b border-border py-2.5 text-[15px] last:border-b-0">
                  <span>{cat}</span>
                  <kbd className="rounded-md bg-panel px-2 py-1 text-xs font-bold">Ctrl {key.toUpperCase()}</kbd>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <LimitsSheet open={limitsOpen} onClose={() => setLimitsOpen(false)} />
      <CurrenciesSheet open={currenciesOpen} onClose={() => setCurrenciesOpen(false)} />

      <ConfirmDialog
        open={installHelp}
        title="Add to home screen"
        message="Open this page in Chrome on your phone, tap the ⋮ menu, then tap “Add to Home screen” or “Install app”."
        confirmLabel="OK"
        onConfirm={() => setInstallHelp(false)}
        onCancel={() => setInstallHelp(false)}
      />
      <ConfirmDialog
        open={confirmSignOut}
        title={isDemo ? "Leave the demo?" : "Sign out?"}
        message={
          isDemo
            ? "The sample data and anything you changed in the demo are cleared."
            : "You can sign in again with Google at any time."
        }
        confirmLabel={isDemo ? "Leave demo" : "Sign out"}
        danger
        onConfirm={() => {
          setConfirmSignOut(false);
          if (isDemo) leaveDemo();
          else signOut(getAppAuth()).catch((err) => console.error("Sign out failed:", err));
        }}
        onCancel={() => setConfirmSignOut(false)}
      />
    </>
  );
};

export default Settings;
