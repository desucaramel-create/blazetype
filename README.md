# BlazeType

**A fast, single-page Pokémon type matchup calculator — now an interactive 3D Pokédex battle arena.**

Pick an attacking type and up to two defending types, and BlazeType shows the
exact damage multiplier — plus a full 18×18 type chart, a ranked list of the
best attackers for any defender, and a Blaziken spotlight with real official
artwork. A floating 3D Poké Ball reacts to your attacking type, the spotlight
card tilts with a holographic foil shimmer, and optional sound effects chime
on super-effective hits. No build step, no framework, no tracking. Just open `index.html`
and start calculating.

## Features

- **Interactive 3D Poké Ball arena** — a floating Poké Ball (built from Three.js
  geometry: red top, white bottom, black band, center button) bobs gently with
  an orbital ring and drifting particles. Drag it to rotate it in real time —
  a "Drag to spin · 3D" hint sits on the stage itself, and a status line
  underneath says in plain words whether the 3D is live ("3D arena live —
  drag the Poké Ball to spin it") or the fallback artwork is showing.
  The ring, particles, and arena light shift color and intensity with the
  active attacking type — orange embers for Fire, yellow arcs for Electric,
  cyan droplets for Water, and so on for all 18 types. Three.js loads from
  cdnjs, with an automatic jsDelivr retry if that CDN is blocked, so the
  arena survives flaky networks. If WebGL is unavailable, the arena falls
  back to static artwork instead of a blank stage.
- **Pokédex gallery** — a grid of 12 popular Pokémon (Pikachu, Charizard,
  Blastoise, Venusaur, Gengar, Eevee, Lucario, Garchomp, Greninja, Mimikyu,
  Umbreon, Dragonite) with real official artwork, names, and Pokédex
  numbers. Tap any card to load that Pokémon as the defender — same as
  searching for it, with its artwork and real types auto-filled.
- **3D holographic foil spotlight card** — the Blaziken spotlight (and the
  searched-Pokémon card) tilt in 3D as you move your pointer, with a subtle
  holographic sheen that follows the pointer across the official artwork.
  The rest of the page keeps its flat matte Pokédex look; the shimmer lives
  only on the cards.
- **Sound effects (optional, off by default)** — a header toggle enables
  procedural Web Audio chimes (zero audio files): a soft tick when you pick
  a type, and a brighter two-note chime on a 2× or 4× Super Effective result.
  The audio context is created only after your first gesture, and the setting
  persists in localStorage.
- **Matchup calculator** — 18 clickable attacking-type chips and up to two
  defending types. Shows the combined multiplier (0×, ¼×, ½×, 1×, 2×, 4×)
  with a plain-English label ("Super effective", "Not very effective",
  "No effect") and a per-type breakdown of the math.
- **Search by Pokémon** — type a Pokémon's name or Pokédex ID (e.g. `gengar`
  or `94`) and BlazeType fetches its live data from PokéAPI, shows its
  official artwork, and auto-fills its real type(s) as the defender. A
  clear button removes it and restores your previous selection. As you
  type, live autocomplete suggestions appear with Pokédex numbers
  (e.g. type `pika` to pick Pikachu #0025); the suggestion list is built
  from the PokéAPI species index, fetched once and cached in
  localStorage, so it stays instant on later visits. If the index can't
  load, direct name/ID search still works.
- **Best attackers** — every attacking type ranked by multiplier against the
  chosen defender(s), with a strength bar so the top picks jump out.
- **Full 18×18 type chart** — color-coded by multiplier (2× / 1× / ½× / 0×),
  with row-and-column highlighting on hover and sticky headers. The
  chart scrolls smoothly sideways on small screens inside its own
  container, with a sticky first column labelled "Attack ↓", a soft fade
  at the right edge, and a "Scroll →" hint that only appears while
  there is more chart to reveal.
- **Blaziken spotlight (interactive)** — the Fire/Fighting Blaze Pokémon
  (#0257), with its weaknesses, resistances, and immunities computed live
  from the same chart data as the calculator, so the numbers can never
  drift apart. A type combination with no immunities shows a muted
  "None (0 immunities)" badge instead of an empty gap. The evolution line
  is clickable — tap Torchic (#0255), Blaziken (#0257), or Mega Blaziken
  (#10050) to switch the spotlight between them: the artwork, name,
  number, type badges, description, abilities, and Weak / Resists /
  Immune lists all update (computed from the chart, never hard-coded),
  the selected stage grows larger and gets an accent border, and the
  Normal / Shiny toggle keeps working for whichever Pokémon is selected.
  Mega Blaziken's Mega Stone, Blazikenite, is named on its stage and in
  the spotlight when it is selected.
- **Mega X / Mega Y** — Blaziken has only one Mega form, so the famous X / Y
  Mega pair belongs to Charizard: Mega Charizard X (#10034, Fire/Dragon,
  Charizardite X) and Mega Charizard Y (#10035, Fire/Flying, Charizardite
  Y), each with official artwork, type badges, and its Mega Stone named.
  Tap a card to load that Pokémon as the defender — same as the gallery,
  with its artwork and real types auto-filled.
- **Real artwork, zero placeholders** — every Pokémon image is real official
  artwork or an animated showdown sprite from the PokéAPI GitHub CDN
  (`raw.githubusercontent.com/PokeAPI/sprites`). If a CDN image ever fails
  to load, the page falls back to the animated sprite, then hides the
  broken image instead of showing a broken-image icon. The Pokémon
  preview card stays completely hidden until a Pokémon is actually
  loaded, so there is never an empty image placeholder.
- **Full light & dark theme engine** — a toggle in the header switches
  `data-theme="light"` / `data-theme="dark"` on `<html>`, transforming every
  surface smoothly (panels, chips, chart cells, and the 3D scene's lighting
  too), saved in `localStorage` so your choice sticks between visits. Both
  themes use matte surfaces: off-white `#F7F7F5` (light) and warm
  charcoal `#141416` (dark). `prefers-reduced-motion` disables the bob,
  tilt, and particle drift.
- **Interactive polish** — smooth transitions, hover states, toast
  notifications (theme changes, copying, defender limit, search results),
  a live "calculations this session" counter (it counts the initial
  calculation on load, then exactly one per real type or Pokémon change),
  and a "Copy result" button.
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

The Pokémon search and the artwork need an internet connection (PokéAPI
and its GitHub sprite CDN). The calculator, chart, and spotlight math all
work fully offline.

## Tech stack

- **HTML5** — semantic, accessible markup (`role="group"`, `aria-pressed`,
  `aria-live` toast, keyboard-focus styles).
- **CSS3** — custom properties for theming, Flexbox/Grid layouts, sticky
  table headers, transitions, and `prefers-reduced-motion` support.
  The design follows a Japanese editorial / Pokédex hardware look: 1px
  hairline borders, tight 2–4px corners, flat matte surfaces, and
  JetBrains Mono for stat readouts.
- **Vanilla JavaScript** — no frameworks. The type data lives in
  `js/types.js`; all UI logic (including the PokéAPI search and the shiny
  toggle) lives in `js/app.js`; the 3D arena lives in `js/arena.js`
  (Three.js r128 via CDN) and the sound synth in `js/sfx.js` (Web Audio
  API, no audio files).
- **Fonts** — Space Grotesk + Inter + JetBrains Mono from Google Fonts,
  with system-font fallbacks if offline.
- **Data** — live Pokémon data from PokéAPI (`pokeapi.co/api/v2/pokemon`);
  artwork from the PokéAPI sprites CDN on GitHub.

## Project structure

```
blazetype/
├── index.html          # Page shell: header, hero arena, calculator, spotlight, chart
├── css/
│   └── style.css       # Light/dark themes, layout, chips, chart, toast, arena, foil
├── js/
│   ├── types.js        # 18-type effectiveness data + multiplier helpers
│   ├── arena.js        # Three.js Poke Ball arena (drag, elemental colors, theme lights)
│   ├── sfx.js          # Procedural Web Audio sound effects (no audio files)
│   └── app.js          # Theme, chips, result, chart, spotlight, search, tilt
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
| Fire → Grass | 2× | Pass |
| Fire → Water | ½× | Pass |
| Electric → Ground | 0× | Pass |
| Fire vs Grass + Steel | 4× | Pass |
| Fighting → Ghost | 0× | Pass |
| Ghost → Normal | 0× | Pass |
| Dragon → Fairy | 0× | Pass |
| Ground → Flying | 0× | Pass |
| Psychic → Dark | 0× | Pass |
| Poison → Steel | 0× | Pass |
| Steel → Fairy | 2× | Pass |
| Fairy → Dragon | 2× | Pass |
| Ice → Dragon | 2× | Pass |
| Rock → Fire | 2× | Pass |
| Bug → Psychic | 2× | Pass |
| Dark → Ghost | 2× | Pass |
| Water → Fire | 2× | Pass |
| Grass → Water | 2× | Pass |
| Electric → Flying | 2× | Pass |
| Fighting → Normal | 2× | Pass |
| Normal → Rock | ½× | Pass |
| Normal → Ghost | 0× | Pass |

Blaziken (Fire/Fighting) defensive profile, computed from the chart:

- **Weak to (2×):** Water, Ground, Flying, Psychic
- **Resists (½×):** Fire, Grass, Ice, Dark, Steel
- **Double-resists (¼×):** Bug
- **Immune to:** none

The script also checked that every attacking type has the correct count of
2× / ½× / 0× entries, that all 324 single-type matchups are in
{0, ½, 1, 2}, and that every dual-type combination lands in
{0, ¼, ½, 1, 2, 4}. All checks passed.

Artwork URLs were verified with `curl` (all HTTP 200): official artwork
for Blaziken (257), Mega Blaziken (10050), Torchic (255), Mega Charizard X
(10034), Mega Charizard Y (10035), shiny artwork for all five, and animated
showdown sprites for all five. The PokéAPI search was tested live for
`pikachu` (Electric), `gengar` (Ghost/Poison), and by ID `94`, plus a 404
for an unknown name. The page was DOM-tested over a local HTTP server with
zero console errors.

QA polish pass (Dec 8, 2026): the Pokémon preview card is fully hidden
until a Pokémon loads (no empty image placeholder); a type combination
with no immunities shows a muted "None (0 immunities)" badge; typing in
the search bar shows live autocomplete suggestions from the cached
PokéAPI species index (1,025 entries, `pokemon?limit=1025`); the
session counter counts the initial calculation on load and exactly one
per real change (re-clicking the selected attack or clearing an already
empty defender list does not count); and the type chart lives in a smooth
horizontal scroll container with a sticky "Attack ↓" first column, a
right-edge fade, and a "Scroll →" hint that appears only while the chart
overflows. All 41 DOM checks passed.

Level 3 arena upgrade (Dec 8, 2026): Three.js r128 Poké Ball arena with
drag-to-rotate, floating bob, orbital ring, and elemental particles that
recolor with the attacking type (verified: cdnjs URL returns HTTP 200);
3D tilt + holographic foil on the spotlight and searched-Pokémon cards;
procedural Web Audio sound effects (default off, gesture-gated, persisted);
system-wide `data-theme` engine that also adapts the WebGL scene lighting.
Re-verified after the upgrade: type math 29/29, DOM checks with a Three.js
stub and the no-WebGL fallback path, zero console errors, zero emojis.
The QA sweep items (immunity badge, no empty `<img>` on load, counter = 1
on load) still hold.

Polish pass (Dec 8, 2026): the arena stage is bigger and unmissable, with
a "Drag to spin · 3D" hint on the stage itself and a plain-words status
line underneath ("3D arena live" or "3D unavailable — showing artwork");
Three.js now retries from jsDelivr if the cdnjs CDN is blocked, so the
3D survives flaky networks; a new Pokédex gallery fills the page with 12
popular Pokémon (real official artwork, all URLs verified HTTP 200), and
tapping a card loads that Pokémon as the defender. The page was
re-verified after the pass: type math, DOM checks, zero console errors.

Interactive spotlight + Mega X / Y (Dec 8, 2026): the evolution line is
now clickable — Torchic, Blaziken, and Mega Blaziken each take over the
spotlight with their own artwork, types, and chart-computed Weak /
Resists / Immune lists, and the shiny toggle works for all three. A new
Mega X / Mega Y section adds Mega Charizard X (Fire/Dragon, Charizardite
X) and Mega Charizard Y (Fire/Flying, Charizardite Y); tapping a card
loads it as the defender. All five new artwork URLs (normal + shiny)
verified HTTP 200. Re-verified after the change: type math, DOM checks,
zero console errors.

## Disclaimer

BlazeType is a fan-made tool. Pokémon and Pokémon character names are
trademarks of Nintendo. Type data follows the standard Generation VI+
type chart. Artwork and Pokémon data come from PokéAPI.
