# Design spec — UI Redesign

Approved by the owner on 2026-12-22. Use these values exactly. The screen files in `screens/` show each layout; their inline styles are the source of truth for sizes. Numbers in the screens are sample data.

## Look in one line

Light grey panels, white cards with large rounded corners, bold black headings, one electric-blue gradient "money card", violet chart line, outlined round icon buttons. Dark mode is the same idea at night.

## Font

- Family: **Onest** (Google Fonts, weights 400, 500, 600, 700, 800), fallback `Inter, system-ui, sans-serif`.
- Page title: 28px (phone) / 32–34px (web), weight 700, letter-spacing -0.5px.
- Card title: 21px (phone) / 24–28px (web), weight 700.
- Big amount: 38–46px, weight 700, letter-spacing -1px.
- Row name: 15–17px, weight 700. Row label (category, date): 12–14px, muted.
- Body: 15–16px. Smallest text: 12px. Inputs: 16px minimum.

## Colors

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| page | `#ffffff` | `#07070c` | Outside the main panel (web) |
| panel | `#f3f3f5` | `#12121a` | Main background, input fill, chips |
| card | `#ffffff` | `#1c1c27` | Cards, sheets, panels |
| ink | `#0b0b12` | `#f2f2f7` | Text, outlined button borders |
| muted | `#6b6b78` | `#a2a2b3` | Labels, secondary text |
| line | `#ececf1` | `#2a2a38` | Row dividers |
| inverse | `#0b0b12` / text `#ffffff` | `#f2f2f7` / text `#0b0b12` | Selected tab, selected chip, active menu item |
| blue | `#1b2bff` | `#4d5bff` | Add expense button, links, focus border |
| link | `#1b2bff` | `#9aa3ff` | Text links, "Just added" label |
| highlight row | `#eef0ff` | `#262a5c` | Just-added row background |
| soft row | `#f7f7f9` | `#232331` | Other rows inside the add panel |
| chart violet | `#7a00d9` | `#c084fc` | Line chart stroke |
| warn (more spending) | `#b0003a` | `#ff7a9c` | "more than last month", ↑ arrows, Sign out |
| good (less spending) | `#0f7a3d` | same | ↓ arrows, income amounts |
| avatar | bg `#d9dbff`, text `#1b2bff` | bg `#262a5c`, text `#c7ccff` | Avatar circle |

Money card gradient (both themes): `linear-gradient(130deg, #4fb6ff 0%, #2b62ff 42%, #1426f5 100%)`, white text, shadow `0 18px 40px rgba(27,43,255,0.25)`.
Cards behind it: `#1220c9` (៛) and `#0a147a` (Ks).

Background glow on the main panel (light): `radial-gradient(circle at 100% 0%, #e2e0ff 0%, transparent 32%), radial-gradient(circle at 0% 100%, #f6dcf2 0%, transparent 28%), #f3f3f5`. Dark: same with `#2a2466` and `#3b1f43` on `#12121a`.

Donut colors (top 3 + Others): `#7a00d9`, `#1b2bff`, `#c9a400`, `#b0003a`.
Category icon colors: keep `src/utils/CategoryConfig.tsx`; icon tile background = category color at about 10% opacity (light) or 20% (dark).

## Shape and spacing

- Radius: main panel 40px (web), big cards 26–32px, money card 28–30px, inputs 16–22px, chips 17–23px (pill), icon tiles 12–14px, round icon buttons fully round.
- Page padding: phone 16–18px; web outer 24px, panel inner 32px. Gap between cards 14–24px.
- Touch targets: 44px minimum. Main buttons 54–62px tall.
- Outlined round icon button: 42–44px, `1.5px solid ink`, transparent fill, 17–18px stroke icon.
- Icons: Lucide-style stroke icons, 1.7–1.8 stroke width.

## Components

- **Money card stack:** front card `$`, behind it `៛` then `Ks`, each shifted right and slightly smaller; the behind cards show their symbol and total on the visible edge. Phone: swipe to bring a card forward, page dots under it. `$` is the default front card.
- **Add expense panel:** see `screens/MobileAdd.dc.html` (phone) and `screens/WebAdd.dc.html` (web). Order: title + close, date row (‹ date ›), amount box (2px blue border) with currency switch, name input, category chips, "Add to <date>" button, "Added to <date>" list, Done.
- **Date picker:** see `screens/MobileDate.dc.html`. 7-column grid, 46px cells, selected = blue fill, today = 1.5px ink outline, has-expenses = 5px blue dot, missing past day = 1.5px dashed warn outline, future = dimmed.
- **List row:** icon tile 36–44px, label above name, amount right-aligned, row height 54–72px, divider `line`.
- **Not counted row:** opacity 0.45 and a "Not counted" label.
- **"New" / "Just added" label:** 12–13px, weight 700, `link` color on `highlight row` background.
- **Tabs (Day/Month/Year/Range):** segmented control on a card background; selected = inverse.
- **Web menu rail:** 96px wide, rounded 40px, logo tile on top, 56px icon buttons, selected = inverse.
- **Phone tab bar:** 4 items, 52px tall, icon + 12px label, selected = blue.
- **Charts:** line chart = 3px violet stroke, gradient fill from violet 28% to 0%, no grid lines, day labels below, dark tooltip pill. Donut = 44px ring, small gaps between segments.

## Screens

| File | What it shows |
| --- | --- |
| `screens/Main.dc.html` | Web dashboard (light; `dark` prop for dark) |
| `screens/MainDark.dc.html` | Web dashboard, dark |
| `screens/WebAdd.dc.html` | Web History day view with the add panel open |
| `screens/WebHistory.dc.html` | Web History, Month tab |
| `screens/WebCompare.dc.html` | Web Compare months |
| `screens/MobileHome.dc.html` | Phone Home (light; `dark` prop) |
| `screens/MobileHomeDark.dc.html` | Phone Home, dark |
| `screens/MobileAdd.dc.html` | Phone add panel, staying open after 3 adds |
| `screens/MobileAddDark.dc.html` | Phone add panel, dark |
| `screens/MobileDate.dc.html` | Phone date picker |
| `screens/MobileDay.dc.html` | Phone day list after Done |
| `screens/PhoneHistory.dc.html` | Phone History |
| `screens/PhoneIncome.dc.html` | Phone Income |
| `screens/PhoneMe.dc.html` | Phone Me / Settings |
| `screens/PhoneLogin.dc.html` | Phone Sign in |

How to read a screen file: the markup between `<x-dc>` and `</x-dc>` is plain HTML with inline styles. `{{name}}` holes and `<sc-for list="{{items}}" as="item">` loops are filled from the object returned by `renderVals()` in the script at the bottom of the file. Files ending in `Dark` only import the light file with `dark` set to true; the dark colors are in the `t` object of that light file. These files are a visual reference only; do not copy the template syntax into the app.

PNG exports of the screens can be added to `screens/png/` by the owner.
