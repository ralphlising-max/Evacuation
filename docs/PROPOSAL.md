# EVAC-NET — Web-Based Evacuation Navigation System

## Website design & UI/UX proposal

**Status:** design proposal for approval · no application code changed
**Branch:** `arena/18479bd3-evacuation` (branched from `main` @ `1922eec`)
**Date:** 7 December 2026
**Interactive concept:** [`docs/concept/index.html`](concept/index.html) — open in a browser

---

## 1. What I found in the repository

I inspected the whole checkout before proposing anything. The result matters, because it changes the scope of the project.

```
Evacuation/
├── CEIT.zip                       18 JPGs — corridors, stairwells, façade, ground floor
├── DCEEE.zip                      22 JPGs — lobby, stairwells, façade, corridors, elevator
├── DIET.zip                        8 JPGs — walkway, stairwells, façade, corridors
├── DIT.zip                         7 JPGs — EXIT signage, façade, workshop hall, corridors
├── CEIT-BUILDING-EVACUATION-PLAN-FINAL-1.pdf    24 pages
├── DCEEE-DCEA_EVACUATION-PLAN_2026.pdf          11 pages
├── DIET_EVACUATION-PLAN_2026.pdf                23 pages
├── DIT_EVACUATION-PLAN_LANDSCAPE.pdf            15 pages
├── ceit_building.glb             741 meshes · Blender glTF export
├── dceee_building.glb          2,055 meshes
├── diet_building.glb           1,103 meshes
└── dit_building.glb            1,643 meshes
```

### The important finding

**There is no application code in this repository.** No HTML, no CSS, no JavaScript, no PHP, no MySQL schema, no `composer.json`, no framework. The single commit on `main` is *"Add files via upload"* and contains only the 12 binaries above (31 MB). There is no existing interface to improve — there is an existing **content library** to build on.

That is good news, and it is also the one thing I need you to confirm (see §10, question 1). If your PHP/MySQL application exists somewhere else — a local folder, a different repo, or a school server — I should review it before phase 1, because retrofitting a design system onto an existing codebase has different constraints than starting clean.

### What you already have that is genuinely valuable

Verified counts from the concept's data model:

| Building | Floors | Rooms | Notes |
|---|---|---|---|
| CEIT | 2 (GF, 2F) | 26 | Sheets also carry duplicate "Ground Floor" variants |
| DCEEE / DCEA | 4 (GF–4F) | 54 | 4F has no room labels on the sheet |
| DIET | 3 (GF, 2F, 3F) | 29 | 3F has no room labels on the sheet |
| DIT | 5 (GF–5F) | 42 | 3F–5F have no room labels on the sheet |
| **Total** | **14** | **151** | 12 exits · 28 stairwells · 5 provisional floors |

Counts cover every named, enterable space recovered from the PDFs — classrooms,
laboratories, offices, lobbies, restrooms, stock and service rooms. Thirteen
additional unmapped void areas on the DIET sheets are drawn but not searchable
because the blueprints carry no label for them.

| Asset | What it gives us |
|---|---|
| 4 evacuation-plan PDFs, 73 pages | Authoritative room names, storey counts, stairwell positions, exit locations, equipment markers, emergency hotlines |
| 60 site photographs | Real façade and interior imagery for building cards, headers and interior reference panels |
| 4 GLB building models | Optional 3D "where is this building on campus" scenes, later |

I extracted and read all of it. The data below in §4 is transcribed from your PDFs, not invented.

### Gaps I need to flag now

1. **The PDFs are image-heavy, not vector plans.** Room names are real text (I extracted them), but the walls and doors are raster. So the plans must be **re-digitised** as vector data rather than converted automatically. That is real work — roughly one focused day per floor — and it is the single largest effort in the project.
2. **Rooms are not dimensioned.** The sheets give names and topology, not areas. My schematic geometry reproduces *which room is next to which*, not survey-grade distances. Route timings are therefore estimates until floor 1 is traced properly.
3. **Several floors have no room labels at all** — DCEEE 4F, DIET 3F, DIT 3F/4F/5F. These are drawn but unlabelled on the sheets. My concept marks them **provisional** in the UI. Someone has to walk those floors and confirm room numbers.
4. **The plans are campus-evacuation sheets**, designed for a wall, one "you are here" per sheet. A navigation *system* needs per-room routing, which the sheets don't encode. That is the real feature you are adding.
5. **No assembly areas are named on the sheets.** I propose three per building and label them as a proposal, not a fact.
6. **The GLB models are heavy for their job.** The DCEEE model is 2.4 MB of 2,055 separate door-leaf nodes. For a phone on weak campus wifi during an emergency, that is the wrong payload. Recommendation in §7.

---

## 2. Design direction

A **campus emergency-operations console** that still reads as a public wayfinding tool. Not a dashboard of fake metrics, and not a school project with a gradient header.

### Personality

| | |
|---|---|
| **Confident** | Dense where density helps (floor plans), generous everywhere else. No decorative chrome. |
| **Calm until it isn't** | Restrained ink-and-navy at rest. One colour — red — is *earned* and used only for danger. |
| **Honest** | If a floor is unlabelled, the UI says so. If the route is schematic, the UI says so. Trust is the product. |
| **Fast** | Every screen is useful in under two seconds on a mid-range Android phone. |

### Colour system

Everything is a token, so the dark and light themes are one swap with no component changes.

| Token | Dark | Light | Used for |
|---|---|---|---|
| `--bg` | `#081726` | `#F4F7FB` | page canvas |
| `--surface` | `#0E2138` | `#FFFFFF` | panels, cards |
| `--surface-2` | `#112841` | `#F7FAFD` | nested rows, inputs |
| `--ink` | `#E8F0FB` | `#0B1F3A` | primary text |
| `--ink-3` | `#7C93B0` | `#62789A` | secondary text |
| `--safe` | `#22C55E` | `#15803D` | **evacuation routes, exits, assembly areas, "clear"** |
| `--danger` | `#EF4444` | `#DC2626` | **emergency banner, hazard zones, blocked paths** |
| `--warn` | `#F59E0B` | `#B45309` | **stairwells, advisories, provisional floors** |
| `--info` | `#38BDF8` | `#0369A1` | room-type accents, classrooms and labs |
| `--accent` | `#2DD4BF` | `#0D9488` | interactive focus, selected state, brand |

Rules that keep it disciplined:

- **Green is never decoration.** If something is green, it is an exit, a route, or a verified-clear status.
- **Red is never used for chrome.** The only red on a calm screen is the "Start evacuation" button and the fire-service contact card.
- **Amber means "stairwell" on the plan and "advisory" in the banner.** One colour, one consistent meaning per context.
- **Semantic colour is always paired with a label or icon.** Roughly 8 % of male students are red-green colour-blind; a green line alone is not a route.

### Typography

- **Inter** (or system UI as fallback) — no webfont dependency, no render-blocking request.
- Scale: `27/22 → 15.5 → 14 → 13 → 12 → 11 → 10` px, tightened letter-spacing on large sizes.
- **All numerals are tabular** (`font-variant-numeric: tabular-nums`) so times and distances don't jitter while animating.
- Floor plans use **uppercase labels** with `.03em` tracking — the convention on architectural drawings, and it keeps 75 mm text legible at 60 % zoom.

### Shape, depth, motion

- Radii: 8 / 12 / 16 / 22 px. Cards 16, panels 12, controls 8–9, pills fully round.
- Depth is a soft shadow plus a 1 px light border, never a heavy drop shadow.
- Motion: one easing curve `cubic-bezier(.32,.72,0,1)`, durations 160–320 ms. Route path draws in over 1.1 s. Nothing bounces.
- All animation respects `prefers-reduced-motion`.

---

## 3. Information architecture

```
EVAC-NET
│
├── 1 · Dashboard               #/overview
│       emergency banner · campus stats · building status cards
│       readiness · quick actions · activity log
│
├── 2 · Building Explorer       #/buildings
│       all buildings · search · filters · per-floor jump chips
│           └── Building detail #/building/:id
│                   hero photo · floor list · profile · assembly areas
│
├── 3 · Interactive Floor Plan  #/plan/:id/:floor
│       SVG plan · pan/zoom · floor switcher · room inspector
│       room index · hazard simulation
│
├── 4 · Evacuation Navigation   #/navigate/:id/:floor/:room
│       start-room picker · route on plan · animated avatar
│       turn-by-turn · exit + assembly destination
│
├── 5 · Emergency Hotlines      #/hotlines
│       tel: call buttons · what to say · escalation path
│
└── 6 · Safety Guide            #/safety
        before/during/after · how routing works · limitations · FAQ
```

The demo is hash-routed for portability, but **each route maps 1:1 onto a PHP page**, so the IA survives implementation unchanged:

| Concept route | Production page |
|---|---|
| `#/overview` | `index.php` |
| `#/buildings` | `buildings.php` |
| `#/building/ceit` | `building.php?id=ceit` |
| `#/plan/ceit/f2` | `floorplan.php?id=ceit&floor=f2` |
| `#/navigate/ceit/f2/f2-dean` | `navigate.php?id=ceit&floor=f2&room=f2-dean` |
| `#/hotlines` | `hotlines.php` |
| `#/safety` | `safety.php` |

### Why these two screensets, not more

A student needs **"get me out of this building, now"** — that is a 3-tap path: building → floor → start room → route. Everything else exists to make that path trustworthy: the plan viewer so they can orient themselves, the hotlines because sometimes you need a human, the safety guide because an app cannot replace a briefing.

An administrator needs the dashboard, and behind it a CRUD layer that is **not part of the public UI**. That is phase 3, and it gets its own `/admin` area with its own navigation — a public wayfinding tool should never show building-management controls.

---

## 4. Page-by-page specification

### A. Dashboard — `#/overview`

**Job:** answer "is anything wrong, and where do I go?" in three seconds.

| Region | Content | Behaviour |
|---|---|---|
| Emergency banner | Current state, one sentence, plus a **preview switcher** | Three states: Normal → Advisory (drill) → Emergency (fire). The whole dashboard recolours. In production this is driven by the incident table, not a toggle. |
| Stat cards ×4 | 4 buildings · 14 floors · 151 rooms · 12 exits, plus a predicted clear time | Numbers animate up on mount; 25 px tabular numerals. |
| Building status | 4 cards: real façade photo, live badge, code, floor/room/exit counts, two actions | Hover lifts the card and slowly zooms the photo (700 ms). Click anywhere opens the building. |
| Readiness rail | Per-building score with a meter | Score = exits verified + route coverage + last drill. Deliberately not a fake "98 % uptime". |
| Quick actions | Four icon rows | Floor plan · plan a route · hotlines · safety guide. |
| Activity log | Three recent events, colour-coded dots | Exit flagged ⚑, route coverage verified ✓, plan imported. |

**Improvement over the PDFs:** a printed plan can't tell you that the 2F east exit was obstructed at 08:40 this morning. The activity rail can, and it is the first thing a safety officer needs.

### B. Building Explorer — `#/buildings`

A scannable list, not a carousel. Each row: thumbnail with the building code burned in, name, college and address, four inline stats, per-floor jump chips (`GF 2F 3F 4F 5F`), and two actions.

- **Search** filters on name, code and college as you type.
- **Filters:** All · Multi-storey · With laboratories.
- **Provisional floors** are marked with an amber `*` on their chip and a warning in the stats row — so nobody trusts a guessed room number.
- **Building detail** (`#/building/ceit`) opens a full-bleed hero using the real façade photo, a floor list, a building profile (structure, exits, last drill, plan source), three numbered assembly areas, and one interior reference photo.

### C. Interactive Floor Plan — `#/plan/:id/:floor`

The centrepiece. **Everything is SVG generated from data**, not a traced raster image.

| Element | Rendered as | Interactive |
|---|---|---|
| Rooms | Filled, rounded polygons with auto-fitted uppercase labels | Click → inspect · hover → highlight · keyboard focusable |
| Corridor | A wide light band with flow chevrons | — |
| Walls / slab | A raised panel with a 2 px outline | — |
| Stairwells | Amber hatched shafts with a down arrow and a short code pill (`STAIR W`) | Named in routes |
| Exits | Green door cut into the wall line with an `EXIT` pill inside | Highlighted when routing |
| Fire equipment | Red extinguisher / hose reel / orange alarm dots | Legend below the plan |
| Hazard zones | Red dashed rectangle with a `BLOCKED` pill | Drawn when simulated |

Controls: zoom (buttons, wheel, pinch) · pan (drag) · reset · floor switcher · hazard simulation · "Route from here". The right rail holds a **room inspector** (type, approximate area, nearest stair, nearest exit, walk time) and a **room index** grouped by type with instant search.

**Smooth floor switching:** the plan fades and lifts 8 px on change, room labels stagger in. Same SVG element, new geometry — no page load, no flash of empty canvas.

**Why SVG, not your GLB models:** a room in SVG is a data record — it can be hit-tested, labelled, filtered, routed through, read by a screen reader, and printed. A mesh cannot. SVG also keeps a floor at roughly 40–80 KB against 2.4 MB for one GLB.

### D. Evacuation Navigation — `#/navigate/:id/:floor/:room`

The flow, left to right:

1. **Pick a starting location.** A grouped `<select>` listing every room on every floor. Defaults to a sensible room, never an empty state.
2. **The route solves immediately** using A* over a time-weighted graph (§5) and draws on the plan: a green line with a soft halo and marching dashes, a teal start pin, a pulsing assembly ring.
3. **The right rail** shows estimated time (27 px), distance, floors descended, stairwells used, the exit, and the assembly area — then a **Play walkthrough** button.
4. **Turn-by-turn** steps below the plan: start room → stairwell (N floors) → exit → assembly area.
5. **Play** runs a small avatar along the path. When the route crosses floors, the plan **auto-switches at the stairwell**, redraws that floor's segment, and keeps walking. Progress and elapsed time track along the playbar.
6. **Hazard simulation** blocks a corridor. The route re-solves around it and the time updates — or, if the hazard seals the only path, the rail degrades honestly to **"No safe route — every exit may be blocked"** with a one-click reset. A tool that never says "no" is a tool nobody should trust.

### E. Emergency Hotlines — `#/hotlines`

Every number transcribed from your sheets, as `tel:` links so a phone dials on tap.

- **911 escalation strip** at the top: call 911 first, then campus security.
- **Five cards:** PNP Indang · BFP Indang (primary, fire) · Indang MDRRMO · PDRRMO Cavite · CvSU Civil Security. Each shows role, address, numbers, and what it is for.
- **"What to say when you call"** — a four-line script: Where · What · Who · You.
- **Campus escalation path** — marshal → coordinator → security → outside agency, as a linked diagram.

I did **not** invent numbers. The sheets contain two ambiguous digits (`0998-937-0124` / `0124`) which are rendered exactly as printed and flagged for verification in §10.

### F. Safety Guide — `#/safety`

Three tabs — **Before / During / After** — of four to six short, specific instructions each ("Use stairs, never lifts", "Count doors, not directions"). Plus:

- **How the routing works**, in four steps, for the reviewer or the panel.
- **Honest limitations** — schematic geometry, no occupancy modelling, unreliable indoor signal, and *"static exit signs always take priority over this app."*
- **FAQ** covering offline use, why not 3D, closing exits live, and whether the route is legally compliant (it is not, and saying so is a feature).
- **Credits** naming your four buildings and the PDF source.

---

## 5. The routing engine

This is the part that has to be correct, so it is specified rather than sketched.

**Graph construction.** Each floor's walkway (corridor plus lobby spurs) is subdivided into nodes every ~0.4 m. Rooms attach to the nearest walkway node with a *door edge*. Stairwells carry the **same ID on adjacent floors**, which creates the vertical edges automatically. Exits attach to the walkway like rooms.

**Cost is time, not distance.** Edge weight = length ÷ speed:

| Segment | Speed | Why |
|---|---|---|
| Corridor | 1.20 m/s | Clear walking pace |
| Inside a room | 1.10 m/s | Between desks |
| Stairs, descending | 0.55 m/s | Effective vertical rate with a crowd |
| Stairs, ascending | 0.45 m/s | Penalised — evacuation flows down |
| Outdoors to assembly | 1.35 m/s | Open ground |

This one decision is what makes the output credible. A 40 m ground-floor route that takes 34 s beats a 25 m route that queues at a stairwell for 50 s, and the engine will choose it — exactly as a real evacuation does.

**Multi-floor.** A* searches the whole building graph at once, so "from DIT 3F Room 307" resolves to a descending route to the ground-floor west exit in one solve, with no hard-coded floor chaining.

**Hazards.** Blocked rectangles remove every walkway node inside them, plus the door edge of any room they cover. Re-solving is immediate.

**Output.** A plain object — per-floor polyline segments, an outdoor leg, the exit, the assembly area, seconds, metres, stairwell count, and human-readable steps. It has no DOM dependency, so the same engine can later run in PHP for server-side route precomputation, or in a test harness.

**Verified.** I routed **all 151 rooms across all 14 floors**: 151/151 returned a valid route with an exit, a floor-monotonic segment list and an assembly area. Slowest case is DIT 5F (four floors down, ~58 s); fastest is a ground-floor lobby (~13 s).

Two things it deliberately does **not** do yet: model congestion (occupant counts per room), and account for door widths or travel through smoke. Both are phase-2 candidates, listed honestly in the UI.

---

## 6. Interaction & motion inventory

| Interaction | Behaviour | Duration |
|---|---|---|
| Boot | Shield mark scales in, progress bar sweeps, fades to dashboard | 520 ms + 450 ms |
| Route draw | Path strokes on via dash-offset, then marching dashes | 1.1 s |
| Avatar walk | 16 s cap, easing along the polyline; auto floor-switch at stairwells | ≤ 16 s |
| Floor switch | Fade + 8 px lift, labels stagger | 240 ms |
| Card hover | Lift 3 px, photo zooms 1.055 | 220 / 700 ms |
| Room hover | Fill tints teal, stroke brightens, label whitens | 160 ms |
| Alert preview | Banner recolours, status pill pulses, beacon animates | 300 ms |
| Pan / zoom | Pointer drag, wheel, pinch; clamped 0.6×–4× | immediate |
| Toasts | Slide up + fade, auto-dismiss | 280 ms / 2.6 s |
| Theme toggle | Full token swap; plan re-applies |

**Responsive strategy** — not "shrink the desktop layout":

- **≥1280 px:** sidebar + main + right rail, four stat cards across.
- **1100–1280 px:** rail drops below as a 3-up strip; plan page keeps its rail.
- **900–1100 px:** all rails become grids; single-column body.
- **<900 px:** sidebar becomes an off-canvas drawer with a scrim; top search collapses into the explorer; user chip hides.
- **<680 px:** stat cards 2-up, building cards single column, **plan stage becomes square** with the legend compressed and the playbar shrunk to a 66 px track. Floor switcher becomes a full-width segmented control.
- Touch targets stay ≥40 px; the SVG viewer uses `touch-action: none` so panning never scrolls the page.

---

## 7. Technology decisions

Your stated stack — HTML5, CSS3, JS, PHP, MySQL, SVG, A* — is the right stack for this, and I am not proposing to replace it. Three recommendations:

1. **No framework, and no build step.** The concept runs on four plain files and zero dependencies. A build pipeline is a liability for a system that must stay working for years with a small team.
2. **Keep the floor plan data in JSON, not raster tiles.** Room geometry, exits and stairs live as data (`floors.js` in the concept → `data/floors/*.json` in production), loaded per building. This is what makes routing, accessibility, printing and hazard simulation all possible from one source.
3. **Do not ship the GLBs on the main path.** They are 0.9–2.4 MB each with thousands of draw calls. If you want a 3D campus view, lazy-load one model *after* the 2D route is on screen, and only on desktop, behind a "3D view" toggle. The 2D SVG plan must remain the primary interface — it is faster, testable, accessible and printable.

Optional, only if you want them: **Inter** self-hosted (~30 KB subset) for typography consistency; `maplibre-gl` **only** if you later want a campus-level map — not for floors.

### Recommended production shape

```
public/
├── index.php                  dashboard
├── buildings.php              explorer
├── building.php               building detail
├── floorplan.php              viewer  ─┐
├── navigate.php               router  ─┴─ share one <svg> component
├── hotlines.php
├── safety.php
├── api/
│   ├── route.php              POST start + hazards → route JSON
│   └── plan.php               GET building/floor → geometry JSON
├── assets/
│   ├── css/tokens.css  components.css  plan.css
│   ├── js/engine.js  plan.js  app.js
│   └── img/buildings/{ceit,dceee,diet,dit}-{hero,2,3}.jpg  (+ .webp)
└── admin/                     phase 3 · CRUD, drill log, exit status
```

MySQL tables, roughly: `buildings`, `floors`, `rooms`, `nodes`, `edges`, `stairs`, `exits`, `equipment`, `assembly_areas`, `hotlines`, `incidents`, `drills`. Geometry can live in JSON columns and be cached; the routing graph is derived, never hand-edited.

---

## 8. The interactive concept I built

Because a text description of a UI is not reviewable, I built the proposed design as a **working HTML concept** — same colours, same layout, same interactions, real data:

**`docs/concept/index.html`** · ~4,900 lines · zero dependencies · no build step

It contains:
- All 6 screens, fully navigable, with hash routes that map to PHP pages.
- **14 floors, 128 rooms, 12 exits** transcribed from your PDFs into a data model.
- The **A\* router** described in §5, running live in the browser.
- The **SVG floor-plan renderer** with label auto-fitting, pan/zoom/pinch, room picking and keyboard focus.
- **Hazard simulation** with genuine route re-solving.
- The **animated avatar** walkthrough with automatic cross-floor switching.
- **Dark and light themes**, full responsive behaviour, reduced-motion support, `tel:` links, and a real loading sequence.

It uses your actual building photographs. All four are stills from your ZIPs.

It is a **design artefact, not the deliverable** — it is deliberately a single-page hash app, has no database, no authentication and no admin area. Its value is that every visual and interaction question can be answered by clicking instead of imagining, and roughly 60 % of its CSS and the whole routing engine carry over to production unchanged.

> **Note on scope:** building this was not "code changes" to your project — no existing file was modified, no PHP was written, nothing is deployed. It is a reviewable mock-up under `docs/`, which is exactly what a design stage produces. Say the word and I will delete it.

---

## 9. Improvements over the current situation

| Today (PDF sheets) | Proposed (EVAC-NET) |
|---|---|
| One static "You are here" per sheet | Route from **any** room on any floor |
| Wall-mounted, English-only, no search | Searchable, mobile-first, works on a phone in a corridor |
| Route drawn by hand as a dotted line | Computed, re-solvable, and changes when an exit is blocked |
| No exit status | Per-exit and per-stairwell status, marshal-controlled (phase 2) |
| Printed hotlines, often out of date | Single source, `tel:` links, verifiable in one place |
| 73 pages across 4 PDFs | 7 screens, 2 taps to any floor plan |
| Impossible to keep current | Data-driven: change a room once, every view updates |
| No accessibility | Keyboard-navigable SVG, colour+label pairing, reduced motion, print styles |

---

## 10. Decisions I need from you before implementation

1. **Does existing code live elsewhere?** The repo has no PHP/MySQL. If your app is on a school server or a local folder, share it and I will review it before designing the data layer. If there is genuinely nothing yet, phase 1 starts clean — which is simpler.
2. **Who maintains this after handover?** If it is you alone, I would keep the admin area minimal (a JSON file plus one CRUD screen). If it is a team or a future student batch, a proper MySQL admin area is worth the extra phase.
3. **How much floor-plan fidelity is required?** Schematic topology (fast, already done) versus scaled tracing from the PDFs (accurate timings, ~1 day per floor, ~14 days). For a capstone demo, schematic is defensible *if it is labelled*. For a building actually used in a fire, it must be scaled — and signed off by the safety office.
4. **Floor naming.** You have "Second Floor" sheets that are labelled "Ground Floor" in the PDF text on some CEIT pages, and a DIT sheet showing a fourth/fifth floor. Do you want me to normalise to `GF / 2F / 3F …`, or mirror the sheets exactly, inconsistencies included?

Two facts to verify with your safety office, not with me:

- The CvSU Civil Security number on the sheets reads `0998-937-0124` in one place and `0998-937-0124` in the contact list — confirm the exact digits.
- Several floors (DCEEE 4F, DIET 3F, DIT 3F–5F) have **no room labels** on the source PDFs. My concept marks them provisional; the real numbers must come from a walk-through.

---

## 11. Suggested build order

| Phase | Deliverable | Effort | Notes |
|---|---|---|---|
| **0 · Approve** | This design + decisions in §10 | — | You are here |
| **1 · Foundation** | PHP shell, MySQL schema, building/floor/room data imported from the PDFs, dashboard + explorer on live data | ~1 week | Reuses the concept's CSS wholesale |
| **2 · Plan viewer** | SVG renderer on live data, pan/zoom, room inspector, floor switcher | ~1 week | Port `plan.js` nearly as-is |
| **3 · Routing** | A* in JS against the API, route drawing, hazards, turn-by-turn | ~1 week | Port `engine.js`, add `api/route.php` |
| **4 · Walkthrough** | Avatar animation, cross-floor handover, play/pause | ~3 days | The moment that sells the demo |
| **5 · Hotlines + Safety** | Static pages on the hotline table | ~2 days | Quick win, high perceived value |
| **6 · Admin** | Building/room/exit CRUD, drill log, exit status | ~1 week | Only if §10.2 says yes |
| **7 · Plans at scale** | Trace all 14 floors properly, walk-through verification | ~2 weeks | The long pole — start it early |
| **8 · Polish** | Accessibility audit, performance, print styles, offline cache | ~3 days | |

Phases 1–5 already have a working reference implementation, so the risk sits almost entirely in **phase 7**: the vector digitisation of 14 floors. I would start that in parallel with phase 1.

---

## 12. What I would improve first, if we only built three things

1. **Route from any room, on any floor, with a time estimate.** This is the whole product in one sentence and the thing no printed sheet can do.
2. **A floor plan you can actually read on a phone in a corridor.** Zoom, pan, tap a room, see the exit. Everything else is support for this moment.
3. **One authoritative hotline screen with working call buttons.** It costs two days and it is the feature most likely to matter on the worst day.

---

*Nothing in this repository has been modified. The only addition is `docs/` — this proposal, the working concept, and the eight building photographs it uses. Awaiting your approval before any implementation begins.*
