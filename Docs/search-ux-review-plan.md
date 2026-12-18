# Serendy — Re-shooting Screens + Search Page UX Review

> Status: Plan pending approval. No changes are to be made until approval is granted.
> Scope approved by the user: (a) delete old screenshots and shoot **all pages** at specified sizes, (b) review the **search page** experience/usability as a UI/UX expert + read `Docs/` + external references + review the flow, and produce **a review + an actionable fixes plan**.
> User decisions: **an automated tool I create and run** (CDP), **a review + fixes plan**, **same folder after deleting the old ones** (`C:\Users\ameer\Desktop\shoots`).

---

## 1. Executive Summary

Two independent tracks:

- **Track (a) — Shooting:** we build a local tool `scripts/shoot.mjs` (built-in Node, no new packages) that launches Chrome via **CDP** and captures **11 surfaces × 4 sizes × 2 themes = 88 screenshots** into the `shoots` folder itself after deleting the 54 old files (`step_*`). Names are organized as `{page}_{w}x{h}_{theme}.png`.
- **Track (b) — Search:** we reviewed [SearchView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx) and [useSearchViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/viewmodel/useSearchViewModel.ts) against `Docs/` (§6.3, §6.5, §6.7, §11) and external references, and found **5 experience/usability gaps that can be fixed now** with no change to contracts and no new libraries.

**Brief review outcome:** the structure is sound (search bar pinned above the list, results counter, "no results" state with a clear button, FlashList v2, chips per DI §6.3 standard). The gaps are confined to **visual rhythm**, **touch target**, **clarity of applied filters**, and **space comfort when filters/keyboard open**.

---

## 2. Current State Analysis

### 2.1 Core Files

| File | Current Role |
|---|---|
| [SearchView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx) | Full view: title + search bar + category strip + filter panel + counter + results list |
| [useSearchViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/viewmodel/useSearchViewModel.ts) | State + filtering (`useMemo`) + price/store/availability filters + natural-language phrase parsing + analytics tracking + navigation |
| [search.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/app/(tabs)/search.tsx) | Thin adapter: `useLocalSearchParams<{ q?: string }>()` → ViewModel → View |
| [useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts) | `onSubmitSearch` = `router.dismissTo({ pathname: '/search', params: { q } })` |
| [tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts) | Single source of tokens (`space`, `radius`, `touch`, `type`) |

### 2.2 Current Search Flow (as in code)

```
Discover (Mic) ──► /voice (formSheet)
                      └─ onToggleDemoRecording → status=review → onSubmitSearch
                                                   └─ router.dismissTo('/search?q=...')
Discover (Q)  ──► /search
Tab "Search"  ──► /search  ─► onChangeQuery (instant filtering via useMemo)
                            ├─ category chips (Single) / Filters button (opens panel)
                            ├─ filter panel: Availability + Price + Store
                            └─ SearchResultCard ──► /product/[id]  (Back returns to Search)
```

**Sound points to preserve:** the search bar is **outside** the list (pinned) to avoid losing focus (a preserved lesson + an explicit comment in the code), `FlashList` v2, `memo` cells, results counter, `ListEmptyComponent` with a "no results" state + a `Clear filters` button, and respect for the required states.

### 2.3 Identified Gaps (against `Docs/` and external references)

| # | Gap | Evidence in Code | Reference |
|---|---|---|---|
| F1 | Results gap is large: `rowSeparator = 24px` | [SearchView.tsx#L379-L381](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L379-L381) | Result-list rhythm (NN/g) |
| F2 | Chips are 36 tall **with no touch expansion to 44** | [SearchView.tsx#L437-L443](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L437-L443) | **DI §6.3**: "36 with touch margin expanded to 44" |
| F3 | `chipRow` is used in two different patterns (horizontal scroll + `flexWrap`) | [L203](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L203) vs [L276](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L276) and [L419-L423](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L419-L423) | Clarity + `flexWrap` is meaningless inside a horizontal ScrollView |
| F4 | Advanced filters (Price/Store/Availability) are **not visible** when the panel is closed (numeric counter only) | `advancedFilterCount` [L134-L135](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L134-L135) | Baymard: applied filters must be visible and removable |
| F5 | When filters + keyboard open, the results height stays cramped (header is entirely fixed) | `header` structure [L148-L338](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L148-L338) | Space comfort on 320×568 |

### 2.4 Screenshots and Tool State

- `C:\Users\ameer\Desktop\shoots` = **54 files** with unorganized names (`step_2..step_28` + derivatives `_media_0`/`_shot_N`), no dimensions/theme in the name.
- **The previous `shot.mjs` tool no longer exists** in the repository (it was temporary) → it will be rewritten.
- Verified execution environment: `node v24.16.0` (has built-in `WebSocket` and `fetch` → **no new packages**), `npx 11.13.0`, Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe` ✅, Edge at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` ✅.
- Two preserved lessons: Chrome on Windows cannot shrink below 504px → **`Emulation.setDeviceMetricsOverride`** is mandatory; and `CI=true` disables watch in Metro → the web server is started once before the run.

### 2.5 Out of Scope (explicitly deferred — not executed now)

- **"Load more"/pagination in Search** — pending real data (remaining item #2 in [serendy-ux-audit-plan.md](file:///c:/Users/ameer/Desktop/Serendy/Docs/serendy-ux-audit-plan.md)).
- **Instant suggestions (autocomplete) + recent searches** — need a data source and a design decision (not in `Docs/`).
- **Sorting** — not required in MB §5.4 nor DI §6.5.
- **Database connection** — explicitly deferred by user decision.

---

## 3. Track (a) — Screenshots Tool and Re-shooting All Pages

### 3.1 Deleting Old Screenshots

- Delete **all** 54 files inside `C:\Users\ameer\Desktop\shoots` while keeping the folder itself (no recursive deletion / no subfolders — none exist).
- Execution via a file-deletion tool (Glob on `shoots/*.png|*.jpg` then delete the list) before running the tool.

### 3.2 New File: `scripts/shoot.mjs`

A single Node tool, **zero dependencies** (built-in modules only: `node:child_process`, `node:fs/promises`, `node:path`, `node:os`, built-in `fetch`, built-in `WebSocket`).

**Logic:**
1. Wait for the web server: poll `http://localhost:8081` (retry ≤ 30s).
2. Launch Chrome with: `--headless=new --remote-debugging-port=9222 --user-data-dir=<tmp> --no-first-run --hide-scrollbars --force-color-profile=srgb --disable-gpu`. (The temporary profile ensures clean `localStorage` → default theme `system`.)
3. Discover CDP: `GET http://localhost:9222/json/version` → `webSocketDebuggerUrl`, or `PUT /json/new` to create a tab.
4. For each (surface × size × theme):
   - `Page.enable`
   - `Emulation.setDeviceMetricsOverride { width, height, deviceScaleFactor: 2, mobile: true }`
   - `Emulation.setEmulatedMedia { features: [{ name: 'prefers-color-scheme', value: 'light'|'dark' }] }` ← **switches theme without a click** because the default mode is `system` (see §5).
   - `Page.navigate { url }` → wait for `Page.loadEventFired` + `await sleep(900)` (render + fonts + images).
   - `Page.captureScreenshot { format: 'png' }` → base64 → write file.
5. Name: `{page}_{w}x{h}_{theme}.png` inside `shoots/`.
6. On completion: close Chrome cleanly (kill the process + delete the temp folder).

**Caps/variables:** `PORT` (8081), `BROWSER` (Chrome by default, Edge as fallback), `SHOOT_DIR` (default `C:\Users\ameer\Desktop\shoots`), `ONLY` (quick filter for a single surface).

### 3.3 Screenshot Matrix

**Surfaces (11):**

| `page` | Path | Note |
|---|---|---|
| `discover` | `/` | Default state |
| `search_default` | `/search` | Empty search |
| `search_query` | `/search?q=bag` | Real results |
| `search_no_results` | `/search?q=zzzz` | "No results" state |
| `saved` | `/saved` | Two-column grid |
| `assistant` | `/assistant` | Conversation |
| `product_detail` | `/product/demo-prod-1` | ID from the demo catalog |
| `settings` | `/settings` | Segmented Control |
| `voice` | `/voice` | formSheet (captured as a page on web) |
| `feedback` | `/feedback` | formSheet |
| `not_found` | `/not-a-route` | `+not-found` |

**Sizes (4):** `320×568`, `375×667`, `390×844`, and `1100×900` (wide).
**Themes (2):** `dark` and `light`.
**Total:** 11 × 4 × 2 = **88 screenshots**.

> Note: additional interactive states (open filter panel, selected chips, the six Voice states) are **not** captured automatically in this run because they require clicks/internal React state; only default states + search variations via `q` are captured.

### 3.4 How to Run (after approval)

```powershell
# 1) Web server (separate window, stays running)
npx expo start --web --port 8081
# 2) After :8081 responds → run the tool
node scripts/shoot.mjs
```

> `CI=true` (session environment property) disables watch in Metro; it does not harm a single screenshot run because the server is started fresh. If we want a run with updated content after search edits: **restart the server first**.

---

## 4. Track (b) — Search Page Experience Fixes (actionable)

> All changes are in [SearchView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx) only. **No change to `useSearchViewModel.ts`**, to any `*_v1` contract, to `Docs/`, nor any new libraries.

### F1 — Reduce Results List Gap

- **File:** `SearchView.tsx` — the `rowSeparator` style.
- **What:** `height: space.lg (24)` → `height: space.md (12)`.
- **Why:** 24px between each result makes ~5 results consume a full screen and violates result-list rhythm. 12 keeps the separation clear with better density.
- **How:** modify a single value in `StyleSheet.create`.

### F2 — Chip Touch Target ≥ 44

- **File:** `SearchView.tsx` — every chip-type `Pressable`.
- **What:** add `hitSlop={{ top: 4, bottom: 4 }}` (keeping `minHeight: 36` visually).
- **Why:** DI §6.3 explicitly states "height 36 with **touch margin expanded to 44**" — and currently only 36 is applied.
- **How:** `const chipHitSlop = { top: 4, bottom: 4 } as const;` and pass it to all search chips (categories + Filters + panel chips + the new active chips). Row spacing is 8 (= 4+4) so there is no overlap.

### F3 — Separate the Row Patterns (`chipRow` dual-purpose)

- **File:** `SearchView.tsx`.
- **What:** replace `chipRow` with two styles:
  - `chipStrip`: `{ flexDirection: 'row', gap: touch.gap, paddingEnd: space.lg }` → used as `contentContainerStyle` for the category strip (horizontal scroll).
  - `chipWrap`: `{ flexDirection: 'row', flexWrap: 'wrap', gap: touch.gap }` → used for the filter panel rows.
- **Why:** clarity, and avoiding meaningless `flexWrap` inside a horizontal ScrollView.
- **How:** modify 3 usage points + the styles.

### F4 — Show Active Advanced Filters (removable)

- **File:** `SearchView.tsx`.
- **What:** a new row below the category strip that appears only when `advancedFilterCount > 0`, showing a chip for each applied filter with a ✕ button that removes it alone:
  - `In stock` → `onToggleAvailable()`
  - `opt.label` (price) → `onSelectPriceFilter('all')`
  - `merchant` → `onSelectMerchant(null)`
- **Active chip style:** `surface2` + `borderStrong` border + ✕ in `textBody` — **no `accentFill`** to preserve the "one Lime per screen" rule (the Lime signal stays confined to the CTA / selected active filter per DI §6.3). Add `accessibilityLabel` to each ✕ (`Remove <filter> filter`).
- **Why:** when the panel is closed the user only sees a number; the row provides transparency and one-step removal (Baymard).
- **How:** a small JSX block inside `header` after the category strip, with `chipHitSlop` from F2.

### F5 — Free Up Space When Filters/Keyboard Open

- **File:** `SearchView.tsx`.
- **What:** move **the filter panel (`filterPanel`) + results counter** from `header` into a memoized `ListHeaderComponent` (`SearchListHeader`) in the order: `filterPanel → resultsCount`. The following stay **pinned above the list**: title + search bar + category strip + active filters row.
- **Why:** the current header is entirely fixed; when the panel (~200px) opens together with the keyboard, the results height becomes very cramped. By moving the panel, space is freed, and the search bar remains pinned (avoiding focus loss — the preserved constraint: **no `TextInput` inside `ListHeaderComponent`**).
- **How:**
  - Pass values as props: `filtersOpen`, `advancedFilterCount`, `onlyAvailable`, `priceFilter`, `selectedMerchant`, `categories` (not needed), `merchants`, + handlers `onToggleAvailable`/`onSelectPriceFilter`/`onSelectMerchant`/`results.length`.
  - Define the component outside `SearchView` with `memo` (to avoid re-rendering on every keystroke).
  - `ListHeaderComponent={<SearchListHeader ... />}` (a memoized element, not an inline function).
- **Acknowledged trade-off:** re-rendering the header when data changes may reset the category strip scroll position — low impact (scrolling while typing is rare), and acceptable in exchange for freed space. Verified visually in §6.

---

## 5. Assumptions and Decisions

| Decision | Value | Reason |
|---|---|---|
| Tool | `scripts/shoot.mjs` with CDP, **no new packages** | Node 24 has `WebSocket`/`fetch`; avoid any dependency (AGENTS: Ask First before adding) |
| Browser fallback | Chrome by default, Edge as fallback | Both verified to exist on the machine |
| Theme switch without a click | `Emulation.setEmulatedMedia(prefers-color-scheme)` | Default theme mode is `system`; temp profile = clean localStorage |
| Override 504px limit | `Emulation.setDeviceMetricsOverride` | Chrome limitation on Windows (preserved lesson) |
| Sizes | 320×568 / 375×667 / 390×844 / 1100×900 | Matches previous verification runs + wide mode |
| File name | `{page}_{w}x{h}_{theme}.png` | Organized and sortable (replaces unorganized `step_*`) |
| Output folder | `C:\Users\ameer\Desktop\shoots` after deleting the old one | User decision |
| Fixes | 5 items in `SearchView.tsx` only | MVP "search usability" without scope creep |
| Touch target | 36 visual + `hitSlop` 4 (→44) | Literal match to DI §6.3 |
| New active chips | `surface2` not `accentFill` | "One Lime per screen" rule |
| Not touching `TextInput` | stays outside the list | Preserved lesson + code comment |
| Not modifying `Docs/` | report in `Docs/` | AGENTS rule |

---

## 6. Verification Steps (mandatory)

1. **Static:** `npx tsc --noEmit` and `npx expo lint` → both exit 0.
2. **Deletion:** confirm `shoots` is empty before the run.
3. **Shooting:** run `scripts/shoot.mjs` →
   - File count = 88, each file > 5KB and its dimensions match (w×2, h×2 pixels due to `deviceScaleFactor: 2`).
   - Sample check: `search_default_320x568_dark.png`, `search_query_390x844_light.png`, `discover_1100x900_dark.png`.
4. **Visual (search) on 320/375/390 + 1100, light/dark:**
   - No horizontal overflow: `document.documentElement.scrollWidth <= window.innerWidth`.
   - Results gap 12px (F1), chips are tappable without overlap (F2), the dual row is separated (F3).
   - Active filters: enable Price + Store + In stock → 3 removable chips appear, and removing each updates results and counter instantly (F4).
   - Open the panel on 320×568 + keyboard → the list retains a reasonable height, the search bar stays pinned, and the category strip does not "jump" while typing (F5).
5. **Flow:** `/voice` → send `bag under 80` → `/search?q=bag under 80` fills the field and filters results; returning from `/product/[id]` goes back to Search.
6. **Accessibility:** all chips have `accessibilityState.selected`/`expanded`, ✕ buttons have `accessibilityLabel`, and no state is conveyed by color alone (✓ present).

---

## 7. Risks and Mitigation

| Risk | Mitigation |
|---|---|
| Chrome cannot connect to CDP inside the session environment | fallback to Edge using the same protocol (`BROWSER=edge`) |
| Direct routes `/voice` and `/feedback` differ on web | capture them as full pages (acceptable); priority given to core surfaces |
| FlashList header re-render resets category scroll position | low and acceptable impact; verified visually in §6.4 |
| Time pressure with 88 screenshots | `ONLY` variable to shoot one surface during development, then a full run |
| Search changes do not appear in screenshots | restart the web server (CI=true disables watch) |

---

## 8. Proposed Execution Order

1. **Delete** the old `shoots` contents.
2. **Write** `scripts/shoot.mjs` + `.gitignore`-logical (the folder is outside the repo anyway).
3. **Run** the web server + the tool → full run (88 screenshots).
4. **Implement search fixes** F1→F5 in `SearchView.tsx`.
5. **Static verification** (`tsc` + `lint`) then **restart + final screenshot run** for search across 4 sizes × 2 themes.
