import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, ChevronLeft } from "lucide-react";

import TopBar from "@/layout/TopBar";
import Switch from "@/components/Switch";
import { useToast } from "@/components/Toast";
import { FluentIcon, RowDeco, SnowCap } from "@/components/theme/Christmas";
import { FirSprays } from "@/components/theme/Forest";
import { useAppearance } from "@/context/AppearanceContext";
import { COLORS, THEMES, festivalOn, themeInfo, type ThemeId } from "@/theme/appearance";
import type { FluentName } from "@/theme/christmas/fluent";
import { todayKey } from "@/utils/period";

/** The icon on each theme's preview card. */
const THEME_ICONS: Record<ThemeId, FluentName> = {
  color: "artist-palette",
  forest: "evergreen-tree",
  christmas: "christmas-tree",
  newyear: "fireworks",
  valentine: "heart-with-ribbon",
  thingyan: "droplet",
};

/**
 * Label
 *
 * Small grey title above a card.
 *
 * @param {React.ReactNode} children - The text.
 */
const Label = ({ children }: { children: React.ReactNode }) => (
  <span data-photo-chip className="pl-1.5 text-[13px] font-bold text-muted-foreground">{children}</span>
);

/**
 * ThemeTile
 *
 * One theme card: a small preview in the theme's colors with its icon, the name and
 * "Any day" or the festival dates. The theme shown now has a border in the main color,
 * a check mark and a "Now" badge. Themes not built yet say "Coming soon" and cannot
 * be picked.
 *
 * @param {ThemeId} id - The theme.
 * @param {boolean} shown - It is the theme shown now.
 * @param {() => void} onPick - Called when the user picks it.
 */
const ThemeTile = ({ id, shown, onPick }: { id: ThemeId; shown: boolean; onPick: () => void }) => {
  const t = themeInfo(id);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={shown}
      aria-disabled={!t.built}
      aria-label={t.built ? `${t.name}, ${t.when}` : `${t.name}, ${t.when}, coming soon`}
      onClick={t.built ? onPick : undefined}
      className={`relative flex flex-col gap-2 rounded-[20px] bg-card px-[7px] pb-2.5 pt-[7px] text-left ${
        shown ? "border-2 border-selected" : "m-[0.5px] border-[1.5px] border-border"
      } ${t.built ? "" : "cursor-default"}`}
    >
      <span
        className={`relative block h-[70px] overflow-hidden rounded-[14px] ${t.built ? "" : "opacity-60"}`}
        style={{ background: t.preview }}
      >
        <span className="absolute left-2.5 right-[44%] top-3.5 h-1.5 rounded-[3px] bg-white/55" />
        <span className="absolute left-2.5 right-[62%] top-[26px] h-1.5 rounded-[3px] bg-white/35" />
        <FluentIcon name={THEME_ICONS[id]} size={42} className="absolute bottom-1 right-1.5" />
      </span>
      {!t.built && (
        <span className="absolute left-[15px] top-[47px] rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-[#3a3a48]">
          Coming soon
        </span>
      )}
      {shown && (
        <span className="absolute right-[13px] top-[13px] flex h-[22px] w-[22px] items-center justify-center rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.25)]">
          <Check size={13} strokeWidth={3.4} className="text-blue" />
        </span>
      )}
      <span className="flex items-center gap-1.5 px-1">
        <span className={`text-[15px] font-bold ${t.built ? "" : "text-muted-foreground"}`}>{t.name}</span>
        {shown && (
          <span className="rounded-full bg-selected px-[7px] py-0.5 text-[11px] font-bold text-selected-foreground">Now</span>
        )}
      </span>
      <span className="-mt-1.5 px-1 text-xs text-muted-foreground">{t.when}</span>
    </button>
  );
};

/**
 * OptionRow
 *
 * One row of the Options card: a title, a short line under it and a switch.
 *
 * @param {string} title - The option's name.
 * @param {string} text - What it does.
 * @param {boolean} on - Its value.
 * @param {(v: boolean) => void} onChange - Called with the new value.
 * @param {boolean} last - No divider under the last row.
 */
const OptionRow = ({
  title,
  text,
  on,
  onChange,
  last,
}: {
  title: string;
  text: string;
  on: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) => (
  <div className={`relative flex min-h-16 items-center gap-3 py-2.5 ${last ? "" : "border-b border-border"}`}>
    <span className="flex flex-1 flex-col gap-0.5">
      <span className="text-base font-semibold">{title}</span>
      <span className="text-[13px] text-muted-foreground">{text}</span>
    </span>
    <Switch label={title} on={on} onChange={onChange} />
    <RowDeco seed={`opt-${title}`} density={0.5} />
  </div>
);

/**
 * Themes
 *
 * The Themes & Color page (Me → Look → Themes & Color), with two tabs:
 * - Themes: the six theme cards (festival cards show their dates; themes not built yet
 *   say "Coming soon" and cannot be picked) and the Seasonal themes and Animations switches.
 * - Color: the Blue / Violet / Plum circles of the Color theme (only Blue is built), and,
 *   while another theme is shown, a note with a "Use Color theme" button.
 * Picking a theme while a festival theme is on by itself also turns Seasonal themes off
 * (otherwise the festival theme would stay), with an Undo.
 * Choices are saved by AppearanceContext (browser and Firebase `preferences/appearance`).
 *
 * @returns {JSX.Element} The Themes & Color page.
 */
const Themes = () => {
  const { appearance, setAppearance, active, seasonalNow } = useAppearance();
  const { show } = useToast();
  const [params, setParams] = useSearchParams();
  const [tab, setTabState] = useState<"themes" | "color">(params.get("tab") === "color" ? "color" : "themes");
  const shownName = themeInfo(active).name;

  // Switches tab and keeps it in the address, so a reload stays on it.
  const setTab = (next: "themes" | "color") => {
    setTabState(next);
    setParams(next === "color" ? { tab: "color" } : {}, { replace: true });
  };

  // Picks a theme by hand. While a festival theme is on by itself, Seasonal themes turn off too.
  const pick = (id: ThemeId) => {
    if (id === active) {
      if (id !== appearance.theme) setAppearance({ theme: id });
      return;
    }
    const before = appearance;
    const festivalShown = seasonalNow && festivalOn(todayKey()) === active;
    setAppearance(festivalShown ? { theme: id, seasonal: false } : { theme: id });
    if (festivalShown)
      show({
        message: "Seasonal themes turned off",
        action: { label: "Undo", onClick: () => setAppearance(before) },
      });
  };

  const color = COLORS.find((c) => c.id === appearance.color) ?? COLORS[0];

  return (
    <>
      <TopBar
        title="Themes & Color"
        hideAddButton
        hideTools
        phoneLeading={
          <Link
            to="/settings"
            aria-label="Back to Me"
            className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-card"
          >
            <ChevronLeft size={22} />
          </Link>
        }
      />

      <div className="flex flex-col gap-3.5 md:max-w-[640px]">
        <div role="tablist" aria-label="Themes and color" data-frost className="flex gap-0.5 rounded-[15px] bg-panel p-[3px]">
          {(
            [
              ["themes", "Themes"],
              ["color", "Color"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={`h-[42px] flex-1 rounded-xl text-[15px] font-bold ${
                tab === value
                  ? "bg-selected text-selected-foreground shadow-[0_6px_14px_-8px_rgba(0,0,0,0.5)]"
                  : "text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "themes" ? (
          <>
            <div className="flex flex-col gap-1.5">
              <Label>Theme</Label>
              <div role="radiogroup" aria-label="Theme" className="xm-host relative grid grid-cols-2 gap-2.5 rounded-[24px] bg-card p-3">
                <FirSprays />
                {THEMES.map((t) => (
                  <ThemeTile key={t.id} id={t.id} shown={t.id === active} onPick={() => pick(t.id)} />
                ))}
                <SnowCap seed={21} />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Options</Label>
              <div className="xm-host relative rounded-[24px] bg-card px-4">
                <FirSprays />
                <OptionRow
                  title="Seasonal themes"
                  text="Festival themes turn on by themselves on their days"
                  on={appearance.seasonal}
                  onChange={(v) => setAppearance({ seasonal: v })}
                />
                <OptionRow
                  title="Animations"
                  text="Falling snow, fireworks and more"
                  on={appearance.animations}
                  onChange={(v) => setAppearance({ animations: v })}
                  last
                />
                <SnowCap seed={33} />
              </div>
            </div>
          </>
        ) : (
          <>
            {active !== "color" && (
              <div className="xm-host relative flex flex-col gap-3 rounded-[24px] bg-card p-4">
                <FirSprays />
                <span className="relative flex flex-col gap-[3px]">
                  <span className="text-base font-bold">{shownName} is on now</span>
                  <span className="text-[13px] text-muted-foreground">
                    Colors work only with the Color theme. {shownName} uses its own colors.
                  </span>
                  <RowDeco seed="color-note" density={1} />
                </span>
                <button
                  type="button"
                  onClick={() => pick("color")}
                  className="h-[46px] rounded-[15px] border-[1.5px] border-link text-[15px] font-bold text-link"
                >
                  Use Color theme
                </button>
                <SnowCap seed={45} />
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <Label>Color</Label>
              <div
                role="radiogroup"
                aria-label="Color"
                className="xm-host relative grid grid-cols-3 gap-2.5 rounded-[24px] bg-card px-3 pb-[18px] pt-[26px]"
              >
                <FirSprays />
                {COLORS.map((c) => {
                  const saved = c.id === appearance.color;
                  return (
                    <span key={c.id} className="flex flex-col items-center gap-2">
                      <button
                        type="button"
                        role="radio"
                        aria-checked={saved}
                        aria-disabled={!c.built}
                        aria-label={c.built ? c.name : `${c.name}, coming soon`}
                        onClick={c.built ? () => setAppearance({ color: c.id }) : undefined}
                        className={`relative h-[60px] w-[60px] rounded-full ${c.built ? "" : "cursor-default opacity-45"}`}
                        style={{
                          background: c.swatch,
                          boxShadow: saved ? `0 0 0 3px var(--card), 0 0 0 5.5px ${c.ring}` : undefined,
                        }}
                      >
                        {saved && (
                          <span className="absolute inset-0 flex items-center justify-center">
                            <Check size={24} strokeWidth={3} className="text-white" />
                          </span>
                        )}
                      </button>
                      <span className="text-sm font-bold">{c.name}</span>
                      {!c.built && <span className="-mt-1.5 text-[11px] font-semibold text-muted-foreground">Coming soon</span>}
                    </span>
                  );
                })}
                <SnowCap seed={57} />
              </div>
              <span className="px-2 pt-0.5 text-[13px] text-muted-foreground">
                {active !== "color"
                  ? `Saved: ${color.name}. It comes back when you use the Color theme.`
                  : "Violet and Plum are coming soon."}
              </span>
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default Themes;
