# CodeArena Architecture

CodeArena is structured into four clean, decoupled layers so new features, pages, problems, and languages can be added without modifying unrelated code.

```text
CodeArena/
├── index.html                  # Home / Landing page
├── pages/                      # Thin, reusable module pages
│   ├── dashboard.html
│   ├── practice.html
│   ├── playground.html
│   ├── contests.html
│   ├── roadmap.html
│   ├── leaderboard.html
│   └── profile.html
├── assets/
│   └── icons/favicon.svg
├── css/
│   ├── variables.css           # Design tokens (colors, type, spacing, glows)
│   ├── reset.css               # Base reset, ambient grid & glow orbs
│   ├── components.css          # Reusable UI primitives (buttons, badges, glass, nav, modal, toast)
│   ├── landing.css             # Landing & sandbox widget styles
│   ├── pages.css               # Reusable layouts for all module pages
│   └── responsive.css          # Tablet & mobile breakpoints
├── data/                       # Data-driven JSON registries
│   ├── config/
│   │   ├── site.json           # Branding, hero metrics, tech stack strip
│   │   ├── navigation.json     # Header links, CTA buttons & footer columns
│   │   ├── languages.json      # Programming languages & Judge0 metadata
│   │   └── phase-modals.json   # Phase status modal specifications
│   ├── problems/
│   │   ├── index.json          # Manifest of all problem JSON filenames
│   │   └── ca-*.json           # One JSON file per coding problem
│   ├── tracks.json
│   ├── contests.json
│   ├── tiers.json
│   ├── leaderboard.json
│   ├── roadmap.json
│   ├── faqs.json
│   └── playground-templates.json
├── js/
│   ├── core/                   # Shared infrastructure (zero UI coupling)
│   │   ├── config.js           # Dynamic PROJECT_ROOT URL resolution
│   │   ├── data-loader.js      # Cached async JSON loader + problem manifest aggregator
│   │   ├── dom.js              # Safe `h()` DOM builder + inline SVG icon registry
│   │   ├── runner.js           # Reusable in-browser JS test-case runner
│   │   └── store.js            # Reactive localStorage state store
│   ├── components/             # Shared UI components
│   │   ├── navbar.js           # Dynamic header & mobile slide-over drawer
│   │   ├── footer.js           # Dynamic footer columns & copyright
│   │   ├── modal.js            # Accessible modal manager
│   │   ├── toast.js            # Auto-dismiss toast notifications
│   │   ├── animations.js       # Scroll reveal, counters & glass hover glow
│   │   └── problem-table.js    # Reusable filterable/searchable problem table
│   ├── modules/                # Isolated feature modules
│   │   ├── arena-preview.js    # Reusable JS sandbox widget
│   │   ├── dashboard.js        # Student Dashboard controller
│   │   ├── practice.js         # Practice Library + Sandbox controller
│   │   ├── playground.js       # Freeform JS code runner & saved snippets
│   │   ├── contests.js         # Contests countdown, filters & reminders
│   │   ├── roadmap.js          # 9-Phase Roadmap explorer
│   │   ├── leaderboard.js      # Leaderboard & Elo tiers controller
│   │   └── profile.js          # Editable local profile & preferences
│   └── main.js                 # Landing page orchestrator
└── docs/
    ├── ARCHITECTURE.md
    └── EXTENDING_GUIDE.md
```

## How Path Resolution Works

`js/core/config.js` calculates `PROJECT_ROOT` dynamically using `import.meta.url`:

```js
export const PROJECT_ROOT = new URL('../../', import.meta.url);
```

This means `index.html` (at root) and every page inside `pages/` (or even deeper subfolders) resolve JSON files, assets, and navigation links reliably with zero hardcoded `../` hacks inside JavaScript.

## Data & State Flow

1. **Static Content (`data/*.json`):** Loaded asynchronously and cached in memory by `js/core/data-loader.js`.
2. **User State (`js/core/store.js`):** Solved problems, bookmarks, contest reminders, recent sandbox runs, and profile preferences live in one reactive `localStorage` store (`codearena_state_v2`).
   - Legacy Phase 1 keys (`codearena_contest_reminders`, `codearena_release_email`) are automatically migrated on first load so no user state is lost.
   - When Phase 6 (Node.js + Express + MongoDB) is added, only `store.js` and `data-loader.js` need API adapters — every UI module stays clean.
3. **Reusable UI (`js/components/`):** `renderNavbar()`, `renderFooter()`, `mountProblemTable()`, `openProblemModal()`, and `mountSandbox()` accept data and callbacks so pages stay tiny and consistent.
