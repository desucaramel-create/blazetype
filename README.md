# 🔥 BlazeType

**A fast, single-page Pokémon type matchup calculator.**

Pick an attacking type and up to two defending types, and BlazeType shows the
exact damage multiplier — plus a full 18×18 type chart, a ranked list of the
best attackers for any defender, and a Blaziken spotlight. No build step, no
framework, no tracking. Just open `index.html` and start calculating.

## Features

- **Matchup calculator** — 18 clickable attacking-type chips and up to two
  defending types. Shows the combined multiplier (0×, ¼×, ½×, 1×, 2×, 4×)
  with a plain-English label ("Super effective", "Not very effective",
  "No effect") and a per-type breakdown of the math.
- **Best attackers** — every attacking type ranked by multiplier against the
  chosen defender(s), with a strength bar so the top picks jump out.
- **Full 18×18 type chart** — color-coded by multiplier (2× / 1× / ½× / 0×),
  with row-and-column highlighting on hover and sticky headers.
- **Blaziken spotlight** — the Fire/Fighting Blaze Pokémon (#0257), with its
  weaknesses, resistances, and immunities computed live from the same chart
  data as the calculator, so the numbers can never drift apart.
- **Dark theme by default, light mode on demand** — a toggle in the header,
  saved in `localStorage` so your choice sticks between visits.
- **Interactive polish** — smooth transitions, hover states, toast
  notifications (theme changes, copying, defender limit), a live
  "calculations this session" counter, and a "Copy result" button.
- **Responsive** — clean two-column layout on desktop, stacked panels and a
  horizontally scrollable chart on phones.

## How to run

No build step and no dependencies. Any of these works:

```bash
# Option 1: open the file directly
open index.html

# Option 2: serve it locally (recommended, so the theme toggle and
# clipboard work in every browser)
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Tech stack

- **HTML5** — semantic, accessible markup (`role="group"`, `aria-pressed`,
  `aria-live` toast, keyboard-focus styles).
- **CSS3** — custom properties for theming, Flexbox/Grid layouts, sticky
  table headers, transitions, and `prefers-reduced-motion` support.
- **Vanilla JavaScript** — no frameworks. The type data lives in
  `js/types.js`; all UI logic lives in `js/app.js`.
- **Fonts** — Space Grotesk + Inter from Google Fonts, with system-font
  fallbacks if offline.

## Project structure

```
blazetype/
├── index.html          # Page shell: header, calculator, spotlight, chart
├── css/
│   └── style.css       # Dark/light themes, layout, chips, chart, toast
├── js/
│   ├── types.js        # 18-type effectiveness data + multiplier helpers
│   └── app.js          # Theme toggle, chips, result, chart, spotlight
└── README.md
```

## How the math works

Each attacking type lists the defending types it hits for 2× (super
effective), ½× (not very effective), and 0× (no effect). Anything not
listed is 1×. Against two defending types the multipliers multiply:

```
Fire vs Grass + Steel  =  2 × 2  =  4×
Water vs Fire + Ground =  2 × 1  =  2×
Bug vs Fire + Fighting =  ½ × ½  =  ¼×
```

Possible combined results: **0×, ¼×, ½×, 1×, 2×, 4×**.

## Verification

The chart data in `js/types.js` was verified with a Node test script
(`node` against the module's exports) covering:

| Case | Expected | Result |
| --- | --- | --- |
| Fire → Grass | 2× | ✅ |
| Fire → Water | ½× | ✅ |
| Electric → Ground | 0× | ✅ |
| Fire vs Grass + Steel | 4× | ✅ |
| Fighting → Ghost | 0× | ✅ |
| Ghost → Normal | 0× | ✅ |
| Dragon → Fairy | 0× | ✅ |
| Ground → Flying | 0× | ✅ |
| Psychic → Dark | 0× | ✅ |
| Poison → Steel | 0× | ✅ |
| Steel → Fairy | 2× | ✅ |
| Fairy → Dragon | 2× | ✅ |
| Ice → Dragon | 2× | ✅ |
| Rock → Fire | 2× | ✅ |
| Bug → Psychic | 2× | ✅ |
| Dark → Ghost | 2× | ✅ |
| Water → Fire | 2× | ✅ |
| Grass → Water | 2× | ✅ |
| Electric → Flying | 2× | ✅ |
| Fighting → Normal | 2× | ✅ |
| Normal → Rock | ½× | ✅ |
| Normal → Ghost | 0× | ✅ |

Blaziken (Fire/Fighting) defensive profile, computed from the chart:

- **Weak to (2×):** Water, Ground, Flying, Psychic
- **Resists (½×):** Fire, Grass, Ice, Dark, Steel
- **Double-resists (¼×):** Bug
- **Immune to:** none

The script also checked that every attacking type has the correct count of
2× / ½× / 0× entries, that all 324 single-type matchups are in
{0, ½, 1, 2}, and that every dual-type combination lands in
{0, ¼, ½, 1, 2, 4}. All checks passed.

## Disclaimer

BlazeType is a fan-made tool. Pokémon and Pokémon character names are
trademarks of Nintendo. Type data follows the standard Generation VI+
type chart.
