# Serendy — Comprehensive UI/UX Audit Report + Remediation Plan

> Status: A plan pending approval. No modification is executed before approval.
> User-approved scope: a comprehensive audit report + a plan, then executing **Save + availability badge + grid on small screens** with merged external research.

---

## 1. Executive Summary

We reviewed all app screens (Discover, Search, Saved, Assistant, Product Detail, Settings, Voice, Feedback) against our principles in `Docs/` and then against external references (Baymard, Nielsen Norman Group, addictive design research).

**Result:** The overall structure is sound and consistent with the principles. But we found **4 confirmed execution defects**, two of which are directly visual (the ones you requested) and two behavioral that only appear as data grows:

| # | Defect | Screen | Severity | Evidence |
|---|---|---|---|---|
| 1 | The "In stock" badge is stretched to the card's full width as if "flattened" | Saved | High | `cardBody` without `alignItems` → the child stretches |
| 2 | The grid collapses to a single column at 320px and leaves a dead gap to the end of the card | Saved | High | `48%×2 + gap12 > 100%` + `minWidth:150` |
| 3 | Favorites are ordered by catalog order, not by most recently saved | Saved | Medium | `items.filter(saved)` |
| 4 | The "Visit store" button breaks onto two lines at 320px | Discover | Low | `v9-320.png` screenshot |
| 5 | The undo Snackbar may be pushed off-screen as items grow | Saved | Medium (latent) | `ScrollView` without `flex: 1` |

All are fixable without changing any contract or adding a library.

---

## 2. Reference Principles (the basis before any opinion)

From `Docs/Serendy_Design_Identity_EN_v1_0.md` §2:

| Principle | Practical meaning | Where it is tested here |
|---|---|---|
| **The product is the hero** | Large images, less text, a calm interface. Any element that does not serve discovery/save/transition is reduced or removed | Saved card, action bar |
| **Speed is felt** | Instant response, immediate placeholder, short motion | Grid, navigation |
| **Lime is signal, not decoration** | It appears where we want the user to look, and if it spreads it loses its meaning | The availability badge must not compete with the lime CTA |
| **Honesty** | Price and availability are displayed truthfully, without embellishment | Availability badge, `unknown` state |

And binding documented decisions:
- **DI §11 (screen schematics):** `Saved | 5.8 | two-column grid, undo Snackbar` → **the intended design is two columns**, not one. Defect #2 explicitly violates this decision.
- **DI §6.1 (Discover card):** the save button is a circle 48 with a 40% black background.
- **DI §6.3 (Chips):** the selected = `accentFill` + `onAccentFill` **with a check icon**.
- **DI §6.7:** each state (Loading/Empty/Error/Image failed/No more/Unavailable) has a specific design — and what is currently implemented covers them.
- **DI §7.10 (performance rules):** "Use FlashList v2 for the Saved grid and search results." **Implemented** — `@shopify/flash-list@~2.3.2` was installed (bundled in SDK 58) and applied to the Saved grid (masonry with two columns) and Search results.
- **DI §8.2 (availability):** unverified = `textMuted` price + "Price may vary" text **with no availability badge** — and what is implemented is correct.
- **DI §7.11 + D12:** a custom tab bar in JS for preserving identity and contrast — and what is implemented is correct.

---

## 3. External Analysis — What Do People and Research Say?

We reviewed 3 axes, and each conclusion is paired with what it means **specifically for our app**:

### 3.1 Saving (Wishlist / Save)
- **Baymard:** about **21% of users rely on the save feature** in practice, and they require it to work **without an account** (a guest can save). The save feature is a "discovery surface", not a purchase step.
  → **For us:** saving is available without sign-up (state is local) ✅ consistent. But the real value of saving — tracking price/availability changes — is not yet announced to the user (MB 5.8 requires "showing the current availability status when available"; the implementation displays the badge only, with no "changed since saved" indicator).
- **Baymard:** **64–69% of stores do not allow all sort options** (price, newest, best-selling, rating). The absence of sorting is a measured problem.
  → **For us:** favorites have no sorting at all and no "newest" — **and this is defect #3**.
- **Complementary reviews:** the best implementation makes the goal of favorites **the later return** (price dropped / back in stock), not merely an archive.

### 3.2 Navigation and Smoothness as Content Grows (the 300-product scenario)
- **Nielsen Norman Group:** infinite scroll **removes landmarks**; "users don't know where they are or how far they've progressed", and **"they cannot easily return to their position — and resetting to the top of the feed is a common and severe frustration"**. Infinite scroll suits aimless exploration, **and it harms the goal-oriented user looking for something specific**.
- **Justinmind / TheCrit:** e-commerce and results "stumble" with the infinite approach because the user compares and returns to something they saw; their proposal: **bounded loads/pages** where goals exist.
- **NN/g Reach:** infinite scroll works where content is of similar importance (like a feed).

**Translating this into Serendy exactly:**

| Surface | Its nature | The right approach | What we have now |
|---|---|---|---|
| **Discover (swipe)** | Aimless exploration, content of similar importance | Infinite scroll/swipe is allowed **provided there are landmarks** | ✅ We have a strong landmark: `3 / 12` + the "No more items" state + an explicit end. **This is the difference between us and TikTok** |
| **Search (300 results)** | Goal-oriented search and comparison | **Pagination/limited count**, not infinite | ⚠️ A `ScrollView` list with no results counter and no "More" |
| **Saved (20+)** | Comparison and return | Grid + sorting + counter | ❌ No sorting, no counter (defects #2 and #3) |

> **The answer to your question "how do we not get lost in navigation?":** The landmarks already exist in Discover (`X / N` + explicit end) and they are better than TikTok. What is missing is **continuity**: returning from a product page should bring you back to the same card, not the start of the feed — and this is what solves the "reset to top" that NN/g warns about. In Search/Saved we need structure (counter + sorting) because they are goal-oriented surfaces.

### 3.3 TikTok's Philosophy and Addictive Design (what we take and what we reject)
- **Variable-ratio reinforcement** is TikTok's core engine: the user does not expect which swipe will reward them → the strongest reinforcement schedule known behaviorally.
- **2026 — the European Commission** classified (preliminarily) "infinite scroll, autoplay, and the personalized recommender" among **addictive design risks** under the DSA; and TikTok objects.
- **Design Frictions (Ruiz, Molina León & Heuer, 2024):** interfaces that introduce **intentional friction** raised **time awareness** and **content recall** among participants.
- **The 2026 mood:** a clear shift from "win attention at any cost" to **"bring real value and let the user leave at ease"**.

**Our derived rule (consistent with our principle "Lime is signal, not decoration" and your goal "we want the user to feel the app isn't annoying"):**

1. **We take** variable reinforcement as a value (any product could be the "find") — without fabricating notifications or fake counters.
2. **We take** smoothness, instant stopping, and interruptibility (documented with us in DI §7.7, quoted from Apple's "Designing Fluid Interfaces").
3. **We reject** hiding landmarks: we show `X / N` and an explicit end ("calm design" is not weakness; rather it is what makes us consistent with the regulatory spirit of 2026).
4. **We reject** tiring friction (extra steps with no benefit). Intentional friction is **where it helps**: confirming a feed reset, and undoing a deletion.
5. **We apply the NN/g principle:** no infinite scroll on goal-oriented surfaces (Search/Saved).

> This also explains why we don't add "engagement notifications" or exaggerated animations: with the principle "the product is the hero" and "honesty", the app becomes addictive through value, not through deception.

---

## 4. Screen Audit (defect by defect, with evidence)

### 4.1 Saved — where the problems are (execution priority)

**Defect #1 — the "In stock" badge is stretched (flattened).**
- Evidence: in [SavedView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/saved/view/SavedView.tsx#L201-L204) the style `cardBody: { padding: space.md, gap: space.xs }` **without `alignItems`** → the default value is `stretch`, so the root of `AvailabilityBadge` (which is a `View` with `flexDirection: 'row'`) stretches to the full card width, appearing as a long gray bar rather than a capsule wrapping the text.
- Comparison: in Discover the badge is inside `priceRow` (a row) and in Search inside `rowFooter` (a row) → it sticks to its content. **So the defect is confined to Saved**, and not in the badge component itself.
- Psychological impact: the extended bar competes visually with the title and price, and violates "the product is the hero".

**Defect #2 — the grid collapsing at 320px.**
- Calculation: `scrollContent.paddingHorizontal = space.lg (16)` → available width at 320 = **288**. The style `gridCard.width = '48%'` with `minWidth: 150` → the actual value is **150** (because 138 < 150). Two cards = `150 + 150 + 12 (gap) = 312 > 288` → **it breaks into a single column**, leaving one card at width 150 and a dead gap of ~138 to its end.
- Visual evidence: `v9-saved-320.png` → a single narrow card on the start of the screen and a wide gap to its end.
- It violates DI §11, which stipulates a **two-column grid**.
- Note: at 375 the available width = 343 → `48% = 164.6`, two cards + gap = 341.2 ≤ 343 → it works barely (margin 1.8px). **Fragile to the extreme**: any increase in the gap or change in font breaks it.

**Defect #3 — no newest-first sorting and no counter.**
- `useSavedViewModel`: `items.filter((item) => item.saved)` → **catalog order**, and the store keeps `savedIds: Set<string>` without a save time ([demoCatalogStore.tsx#L130-L144](file:///c:/Users/ameer/Desktop/Serendy/src/features/catalog/model/demoCatalogStore.tsx#L130-L144)).
- The result with 20 products: the product you saved a second ago may appear at the end of the grid → the user thinks the save failed.
- The title is fixed "Saved" with no count → they don't know how many they have.

**Defect #5 — the risk of the Snackbar being pushed off-screen (latent).**
- `<ScrollView contentContainerStyle={...}>` without `style={{ flex: 1 }}`, and the Snackbar is its sibling in a `flex: 1` column.
- Today (6 items) it does not overflow. But with 20+ items the ScrollView grows to its content length and pushes the Snackbar off-screen → **the undo opportunity is lost**, and this is the sole essence of deletion protection.

### 4.2 Discover

- **Defect #4 — the "Visit store" button breaks onto two lines at 320.** Evidence: `v9-320.png` ("Visit / store" appeared). The cause: `visitButton: { flex: 1 }` inside `actionBar` (row, gap 8) whose width is 272px; after `iconActionButton (48)` and `Next (~88)` about 120px remains, and the button content (text + ↗ icon + 32 padding) ≈ 130px → it wraps.
- **Good:** the availability badge inside `priceRow` is sticky ✅; the navigation landmark principle `X / N` + explicit end ✅; the swipe is interruptible and respects Reduce Motion ✅; a visible alternative for every gesture (Previous/Next) ✅ (DI §7.2).
- **Design note (not a defect, for the report):** the hint text "Swipe up for next · Swipe down for previous" appears **always** on every card. Later proposal: it appears only in the first session (there is already `markOnboardingHintSeen` in the store) — out of scope for this round.

### 4.3 Search

- ✅ The fields, states, and compliance with DI §6.5.
- ⚠️ No **results counter** ("12 results") — important at 300 results (NN/g: the goal-oriented user needs landmarks).
- ⚠️ No **"More"/pagination** — the list is `ScrollView` + `map`; with 300 results the infinite list becomes a defect, not a feature.
- ⚠️ `chipRow` is used with two different styles: a horizontally scrollable row (categories) and `flexWrap` (the filter panel) → incomplete consistency.
- ⚠️ There is no results-count field in the title, and `list.gap = space.lg (24)` is relatively too much air for results.

### 4.4 Assistant

- ✅ Consistent with DI §6.6: the user bubble is `surface3`, the assistant reply has no bubble, Lime only for the send button and suggestions, and small horizontal cards.
- ⚠️ Welcome suggestions appear only with the `welcome` message — fine, but there is no "Start over" button after the first conversation (the user stays in an old conversation when returning).

### 4.5 Product Detail

- ✅ We reviewed it in full in the previous round: hierarchical rhythm, a badge sticky to the price, a Hero ≤ half the screen, a two-column wide mode, a single-line `Visit store`, DI 6.4 for the light theme.
- ⚠️ "Similar products" exists (DI §8.5) — good.

### 4.6 Settings / Voice / Feedback

- ✅ Settings: all sections exist (appearance, market, notifications, privacy, deletion, diagnostics).
- ✅ **Settled (#7):** the selection chips in Settings are a **Segmented Control** (single choice) and not Filter Chips — intentionally keeping `surface3 + borderStrong + ✓` instead of `accentFill` in DI §6.3, because Settings has only one Lime signal (the "Send Beta Feedback" CTA), and filling all the selectors with Lime violates the "one Lime per screen" rule (DI 6.2). It is documented inside the code and in §7.
- ✅ Voice/Feedback are sheets with DI §6.9 specs.

---

## 5. Scenario Questions — and Their Proposed Answers

> These are the questions you asked me to raise; I arranged them along with a ready recommendation so the plan is final.

**Q1 — We have 300 products in Discover: how do we stay smooth?**
- Swipe never renders the whole list: a window of 3 cards + prefetch, and pagination already exists with a cursor in `useDiscoverViewModel`.
- The landmarks remain: `X / N` + an explicit "No more items" → no "endless slider with no end".
- **Missing:** continuity — when returning from a product's details it should return to **the same card**, not the start (NN/g warns about "resetting to the top of the feed"). **Recommendation: we keep the index of the last card in the store** (out of this round, but it is the most important experience fix after saving).

**Q2 — How do we not get lost in navigation?**
- The structure is correct: product details are **outside** the tabs, so the back button returns to the source tab.
- Recommendation: pin the grid/list position on return (saving the scroll index) because this is the real source of "getting lost", not the number of screens.

**Q3 — We have 20 saved products: how do we handle it?**
- **Newest first** (defect #3).
- A counter in the title (`Saved · 20`).
- **Fixed two columns** (DI §11) — defect #2 fixes it.
- At 20+ we later propose **separating "unavailable" into a lower section** because MB 5.8 requires showing current availability, and comparison surfaces benefit from grouping. (Out of scope now, mentioned for the report.)
- As the count grows further → **FlashList v2** as DI §7.10 stipulates (it needs your permission to add the library).

**Q4 — Do we add "price changed since saved"?**
- It is the real value of saving (Baymard). It needs a save time + a verification date. **We recommend it as a next item**, and don't add it now to avoid non-real data (the honesty principle).

**Q5 — Do we prevent saving without an account?**
- No. Baymard recommends that saving works for the guest, and our state is already like that ✅.

---

## 6. Execution Plan (the exact files and changes)

> All modifications are confined to the style/view + ordering in the ViewModel. **No change to any `*_v1` contract, and no modification of `Docs/`.**
>
> **Update:** item 6.1 (the manual grid via `onLayout`/`cardWidth`) was later replaced by the **FlashList v2** implementation (`numColumns=2` + `masonry`) — see §9 #5.

### 6.1 [SavedView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/saved/view/SavedView.tsx) — fixes #1, #2, #5 + the counter

1. **`ScrollView`**: add `style={styles.scroll}` with `scroll: { flex: 1 }` → the Snackbar stays pinned to the bottom of the screen no matter how many items there are (fix #5).
2. **A measurable grid**: add a `gridWidth` state via `onLayout` on `<View style={styles.grid}>`, and compute:
   ```
   const GRID_GAP = space.md;           // 12
   const columns = 2;                    // DI §11: two-column grid
   const cardWidth = gridWidth > 0 ? (gridWidth - GRID_GAP * (columns - 1)) / columns : undefined;
   ```
   and apply it to the card: `style={[styles.gridCard, cardWidth ? { width: cardWidth } : null, {...}]}`.
3. **Grid styles**: remove `width: '48%'`, `minWidth: 150`, and `maxWidth: 296` from `gridCard` (it becomes only `position: 'relative'`, `borderRadius`, `overflow: 'hidden'`), and keep `grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md }`.
4. **The badge (fix #1)**: wrap it in a row container so it sticks to its content:
   ```tsx
   <View style={styles.badgeRow}>
     <AvailabilityBadge status={item.availability.status} />
   </View>
   ```
   with `badgeRow: { flexDirection: 'row' }` — we do not touch the shared `AvailabilityBadge`.
5. **The title with a counter**: `Saved` + a small count in `theme.textMuted` from `savedCount` (coming from the ViewModel).

### 6.2 [useSavedViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/saved/viewmodel/useSavedViewModel.ts) — fix #3

- Receive the save order from the store (below) and sort `cards` **descending by save time**, while keeping `formattedPrice`.
- Add `savedCount: number` to `SavedViewModel` (represents `cards.length`).
- On `onUndoRemove` the product returns **to its original position** chronologically (because the time is stored in the store) — correct behavior automatically.

### 6.3 [demoCatalogStore.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/catalog/model/demoCatalogStore.tsx) — supporting save time

- Add `savedAt: Map<string, number>` (or `Record<string, number>`) to the state.
- In `setSaved(productId, true)`: `savedAt.set(productId, Date.now())`; and on cancel `delete`. And on re-save the time is updated (newest first).
- Expose `savedOrder: string[]` (identifiers sorted descending by time) within the context value — so the ViewModel stays clean and does not read the Map directly.
- Initial value: items already saved in `DEMO_CATALOG` get an ascending time in their order of appearance (so the initial order stays logical and stable).

### 6.4 [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx) — fix #4

- `actionBar`: add `flexWrap: 'wrap'`.
- `visitButton`: convert it to `{ flexGrow: 1, flexBasis: 148 }` instead of `{ flex: 1 }`.
- The button text: add `numberOfLines={1}`.
- **Result:** at 320 the CTA drops to a single full-width line (preserving Lime as a single signal), and at 375+ it stays in one row as it is.

---

## 7. Assumptions and Decisions

| Decision | Value | Reason |
|---|---|---|
| Number of favorites columns | **Always 2** | DI §11 stipulates a "two-column grid" |
| Card width calculation method | `numColumns` in FlashList instead of `%` ratios/`onLayout` | Ratios + gap are fragile; FlashList distributes the columns by itself |
| Source of favorites ordering | `savedAt` in the catalog store | We do not add fake time in the view |
| Grouping "unavailable" | A lower section titled `Unavailable` via `ListFooterComponent` | MB 5.8: highlighting availability; the comparison surface benefits from grouping |
| Settings chips | Documented **Segmented Control** (`surface3 + ✓`) not Filter Chip | Avoiding multiple Lime signals (Settings has one lime CTA) |
| Not touching `AvailabilityBadge` | The container in SavedView is responsible | The shared component is sound in Discover/Search |
| FlashList v2 | Installed (`@shopify/flash-list@~2.3.2`) and applied to Saved/Search | DI §7.10; with user approval (AGENTS: Ask First) |
| Not modifying `Docs/` | The report is in `Docs/` only | AGENTS rule |

---

## 8. Verification Steps (mandatory)

1. **Static:** `npx tsc --noEmit` and `npx expo lint` → both exit 0.
2. **Visual (Web + CDP via the `shot.mjs` tool):**
   - **Saved at 320×568 and 375×667 and 390×844:** verify two columns, no dead gap, the badge as a sticky capsule, and no overflow (`overflowY == 0`).
   - **Saved in the "all products saved" state** (to test pinning the Snackbar) at a wider short height (like 320×480) → the Snackbar is visible within the screen.
   - **Discover 320×568:** "Visit store" in a single full-width line, no overflow, and the bottom bar visible.
   - **Search 320×568** to make sure it is unaffected.
   - **Wide mode 1100px:** favorites are two columns with a larger size (no excessive enlargement), and the items are centered.
3. **Visual (light/dark):** repeat the core screenshots on `light` to verify contrast (DI 6.4).
4. **Flow verification:** save/unsave → the "newest first" order updates immediately, and the Snackbar and undo work.
5. ⚠️ **An important operational note:** the session environment runs with `CI=true`, meaning Metro runs in **CI mode without watch/reload**; any modification will not appear in the screenshots except **after restarting the web server**. It must be restarted before every verification round.

---

## 9. Out of Scope Now (report recommendations only)

### Done
- [x] **#1 (scroll position)** — Discover: `feedCursorIndex` was moved from local state to the catalog store. Saved: `savedScrollOffset` is saved in the store on focus loss (`useFocusEffect`) and restored via `scrollToOffset` after `onLoad` in FlashList.
- [x] **#2 (partially)** — the **results counter** in Search.
- [x] **#4** — grouping "unavailable" in a titled lower section (`Unavailable`) below the favorites grid. The split is in `useSavedViewModel` (`availableCards` / `unavailableCards`), and the rendering via `ListFooterComponent` (unavailable at the end of the grid, while `unknown` stays in the main grid).
- [x] **#5** — **FlashList v2** for the Saved grid (`numColumns=2` + `masonry`) and Search results.
- [x] **#6** — the swipe hint appears in the first session and on the first card only (`showSwipeHint`).
- [x] **#7** — Settings chips: documented **Segmented Control** (keeping `surface3 + ✓`) not Filter Chip, preserving a single Lime signal (CTA).
- [x] **#8** — the "New conversation" button in Assistant.

### Remaining
- [ ] **#2 (follow-up)** — "More"/pagination in Search (a goal-oriented surface with hundreds of results).
- [ ] **#3** — a "price/availability changed since saved" indicator (needs real data).
- [ ] **Database wiring** — enabling `onEndReached`/`onEndReachedThreshold` and `ListFooterComponent` with keyset/cursor in Saved/Search (the FlashList structures are ready: `keyExtractor` + `memo` cells; note that `ListFooterComponent` in Saved is now dedicated to the "unavailable" section).

---

## 10. DI §16 Pre-Delivery Checklist

- [ ] Every screen is covered by its states (Loading/Empty/Error/Image failed/Unavailable/No more).
- [ ] No raw HEX outside `tokens.ts`, and motion from `@/theme/motion`.
- [ ] One Lime per screen, and contrast preserved in light and dark.
- [ ] Touch targets ≥ 48, and a visible alternative for every gesture.
- [ ] `npx expo lint` + `npx tsc --noEmit` pass.
- [ ] Visual verification at 320/375/390 + wide mode.
