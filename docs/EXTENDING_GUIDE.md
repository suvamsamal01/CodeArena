# CodeArena Extending Guide

Follow these recipes to add new content, pages, or features without modifying existing core logic.

---

## 1. Add a New Coding Problem (No HTML or JS edits!)

1. Create a new JSON file inside `data/problems/`, e.g. `data/problems/ca-217-contains-duplicate.json`:

```json
{
  "id": "CA-217",
  "slug": "contains-duplicate",
  "title": "Contains Duplicate",
  "shortTitle": "Duplicate?",
  "difficulty": "Easy",
  "topics": ["Arrays", "Hash Set"],
  "targetTime": "O(n)",
  "description": "Return true if any value appears at least twice in the array, and false if every element is distinct.",
  "examples": [
    "Input: nums = [1, 2, 3, 1]\nOutput: true"
  ],
  "constraints": [
    "1 <= nums.length <= 10^5"
  ],
  "hint": "Track seen values in a Set and return true as soon as you see a repeat.",
  "sandbox": {
    "fnName": "containsDuplicate",
    "brief": "Return true if any value repeats in nums.",
    "starterCode": "function containsDuplicate(nums) {\n  const seen = new Set();\n  for (const n of nums) {\n    if (seen.has(n)) return true;\n    seen.add(n);\n  }\n  return false;\n}",
    "solutionCode": "function containsDuplicate(nums) {\n  return new Set(nums).size !== nums.length;\n}",
    "testCases": [
      { "label": "Case 1", "args": [[1, 2, 3, 1]], "expected": true },
      { "label": "Case 2", "args": [[1, 2, 3, 4]], "expected": false }
    ]
  }
}
```

*(The `sandbox` block is optional. Omit it for read-only/Phase 4 problems.)*

2. Register the filename in `data/problems/index.json`:

```json
[
  "ca-001-two-sum.json",
  "ca-217-contains-duplicate.json"
]
```

That's it! It automatically appears in:
- Landing Page problem table & hero counter
- `pages/practice.html` full catalog & filters
- Live JS Sandbox tabs (if `sandbox` is provided)
- `pages/dashboard.html` solved count & difficulty breakdown

---

## 2. Add a New Programming Language

Edit `data/config/languages.json`:

```json
{
  "id": "rust",
  "label": "Rust",
  "selectLabel": "Rust (Phase 7 · Judge0)",
  "extension": ".rs",
  "status": "planned",
  "runner": "judge0",
  "judge0Id": 73,
  "commentPrefix": "//",
  "phase": 7,
  "badge": "Phase 7",
  "notes": "Compiled Rust runner via Judge0."
}
```

Every sandbox dropdown and Profile language preference selector updates automatically.

---

## 3. Add, Rename, or Reorder Navigation Links

Edit `data/config/navigation.json`:
- `primaryNav` controls both the desktop pill bar AND the mobile slide-over drawer.
- `navActions` controls the right-side CTA buttons (use `href` for links or `modal` to open a `phase-modals.json` modal).
- `footerColumns` controls every column in the footer across all pages.

---

## 4. Add a New Page / Module (e.g., `Admin` or `Tracks`)

1. **Create the HTML shell:** Copy `pages/roadmap.html` to `pages/admin.html` and update `<body data-page="admin">` and the module `<script>` tag to `../js/modules/admin.js`.
2. **Create the JS module:** Create `js/modules/admin.js`:

```js
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';

async function initAdminPage() {
  initModalSystem();
  await Promise.all([renderNavbar('admin'), renderFooter()]);
  // Load your JSON data & render UI using h() from ../core/dom.js
  initAnimations();
}

initAdminPage();
```

3. **Register it in navigation:** Add an entry in `data/config/navigation.json`:

```json
{ "id": "admin", "label": "Admin", "href": "pages/admin.html", "pages": ["admin"] }
```

The navbar, mobile drawer, and active page highlight work automatically!

---

## 5. Add a New Reusable UI Component

1. Create `js/components/my-widget.js` exporting a pure mount function: `export function mountMyWidget(container, data, callbacks = {})`.
2. Build DOM nodes safely using `h()` and `icon()` from `js/core/dom.js`.
3. Style it using CSS tokens from `css/variables.css` (`--glass-bg`, `--border-subtle`, `--accent-violet`, `--radius-lg`, etc.) in `css/components.css` or `css/pages.css`.
4. Import and mount it inside any page module.

---

## 6. Swapping `localStorage` for a Backend API (Phase 6)

1. Update `js/core/data-loader.js` URLs from `data/*.json` to your Express API endpoints (e.g., `/api/problems`).
2. Update `js/core/store.js` mutators (`markSolved`, `toggleBookmark`, `toggleContestReminder`, `updateProfile`) to `fetch()` your REST API.
3. Feature modules do not need to be rewritten.
