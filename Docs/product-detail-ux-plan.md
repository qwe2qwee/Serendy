# Product Detail Page Improvement Plan — UI/UX + Visual Rhythm

**Scope:** Product detail page (`/product/[id]`) + unifying rhythm and spacing with the rest of the screens.
**References:** `Docs/Serendy_Design_Identity_EN_v1_0.md` (DI), `Docs/Serendy_MVP_Product_Blueprint_EN_v1.3.md` (MB), `AGENTS.md`, and screenshots `C:\Users\ameer\Desktop\shoots`.
**Status:** ✅ Implemented in code (updated 2026-12-19). The tables below ("observed gaps") describe the state before implementation and are kept as a plan record; **the code is the reference for the actual state**.

---

## 1. Summary

The detail page works functionally and implements most of `DI §11.2`, but it **has not gone through the visual development pass** that the Discover screen went through. The core gap is that its vertical rhythm is "flat" (all elements spaced at 4px) and its side margin (16) does not share the same source of truth as Discover, with 3 explicit violations of the identity file (`DI §6.3` chips, `DI §8.2` data honesty, `DI §7.6` haptics).

The plan addresses this through: a single responsive source for the side margin (16 mobile / 24 wide), a hierarchical vertical rhythm (grouping by proximity), fixing price display honesty, a marketing-driven reordering of the wide column, and adjusting the hero image height so the name and price remain above the fold.

---

## 2. Current State Analysis

### 2.1 Visual Evidence (before / after)

| Screenshot | State | Note |
|---|---|---|
| `step_8.png` | Discover — **before** | Card without enough side space, and multiple Lime buttons competing (`Next` + `Visit store`) |
| `step_21.png` | Discover — **after** | Card breathes, one Lime signal, applying the light-mode inversion rule (black button with Lime text) |
| `step_16.png` | Product detail — **before** | `‹` and `♥` at top, image on left, and details column on right. **Large empty space at the bottom** and details stacked at the top. Price `79,00 €` on the left and `In stock` glued to the right edge (visual tension), and vertical spacing is cramped |

**Why does it deserve an evolution?** Because Discover got a "space and rhythm" pass while the detail page — a **purchase-decision** screen — remained on a flat rhythm with a non-unified margin. A product that gives the user breathing room while browsing and then squeezes them on the decision page loses trust at the critical moment.

### 2.2 Gaps Observed in the Code

> **Implementation update (2026-12-19):** Gaps #1–#9 below have all been addressed in the code (see §4): `useContentGutter()` was added, `light.surface1='#F1F4F8'`, `haptic.select()` enabled, and the rhythm / price row / `unknown` state / option chip / wide layout were implemented in [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx). The table is kept as a record of the pre-implementation state.

| # | Location | Problem | Reference |
|---|---|---|---|
| 1 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L340-L347) | Side margin `space.lg (16)` while Discover uses `space.xl (24)` — no single source of truth | DI §5 |
| 2 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L408-L422) | `metaBlock.gap = space.xs (4)` for all elements: brand/name/price/date — **no hierarchy**, rhythm is flat | DI §5 |
| 3 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L417-L422) | `priceRow` with `justifyContent: 'space-between'` throws the availability badge to the far edge ⇒ dead space between price and availability | screenshot `step_16` |
| 4 | [AvailabilityBadge.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/AvailabilityBadge.tsx#L18-L31) | `unknown` status rendered as a **pill badge** while the identity requires text **without a badge** | DI §8.2 `[Not verified]` |
| 5 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L451-L460) | `variantChip` has no check icon on selection ⇒ **state by color alone** (forbidden) | DI §6.3, DI §9 |
| 6 | [useProductDetailViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/viewmodel/useProductDetailViewModel.ts#L156-L172) | Selecting an option does not fire a haptic (`haptic.select()`) | DI §7.6 |
| 7 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L11) | `HERO_MAX_HEIGHT = 420` fixed, unaware of screen height ⇒ on small screens the image swallows the screen and the name/price disappear | MB §5.3, screenshot `step_16` |
| 8 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L173-L215) | In wide mode: `Similar items` and CTA inside the column ⇒ long empty tail at the bottom of the page | screenshot `step_16` |
| 9 | [tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts#L37) | `light.surface1 = '#F0F4F8'` while the identity uses `#F1F4F8` (documented deviation) | DI §3 (line 122), review log (line 868) |

### 2.3 Correct Spacing (do not touch)
- Top buttons `touch.min (48)` full circle, a `hairline` divider above the sticky footer, Affiliate disclosure as Caption text near the button, and an exit icon `↗` on the store button — all conform to `DI §5/§8.3/§11.2`.
- `ProductVisual` handles image failure with an icon (no name duplication) `DI §6.7`, and the four states exist (Loading is not required because the demo catalog is synchronous; Empty/Error/Image-failed/Unavailable exist).

---

## 3. User Decisions (clarification pass)

| Decision | Choice |
|---|---|
| Scope | Detail page + **unifying rhythm/spacing** with the rest of the screens |
| Side margin | **Gradated: 16 on mobile / 24 on wide screen** |
| Wide layout | **Marketing-driven reordering of columns** (CTA inside content, reducing bottom empty space) |

---

## 4. Proposed Changes

### 4.1 `src/lib/layout.ts` — single source for the side margin

**What:** Add `useContentGutter()` alongside `useIsWideWeb()`.
**Why:** End the discrepancy between 16 (detail) and 24 (Discover) through a single declared rule instead of numbers scattered across files.
**How:**

```ts
import { space } from '@/theme/tokens';

/**
 * Content side gutter: 16 on phones (DI 5, Screen side margin),
 * 24 on wide web so long lines and the two-column layout can breathe.
 */
export function useContentGutter(): number {
  return useIsWideWeb() ? space.xl : space.lg;
}
```

> Import from `@/theme/tokens` directly (not from the barrel `@/theme`) to avoid pulling `ThemeProvider` into a low-level layout module. No import cycle: `tokens.ts` imports nothing from `src/lib`.

### 4.2 `src/theme/tokens.ts` — remove a documented deviation

**What:** `light.surface1` from `'#F0F4F8'` to `'#F1F4F8'`.
**Why:** The code violates the identity file, and the identity states that the correct value is `#F1F4F8` (a rounding difference). Removing the deviation now is cheaper than tracking it later. The difference is visually imperceptible (the `surface1` layer is in light mode only).

### 4.3 `src/features/product/viewmodel/useProductDetailViewModel.ts` — option selection haptic

**What:** Fire `haptic.select()` when the option actually changes.
**Why:** `DI §7.6` and `DI §7.6 table` call for a haptic on **Chip selection**. Currently there is no tactile feedback.
**How:**

```ts
const onSelectVariant = useCallback(
  (variantId: string) => {
    if (selectedVariantId === variantId) return; // no haptic on re-selecting the same option (DI 7.6: not on every touch)
    void haptic.select();
    setSelectedVariantId(variantId);
  },
  [selectedVariantId],
);
```
No change to the shape of the exported `ProductDetailViewModel` (same signature).

### 4.4 `src/features/product/view/ProductDetailView.tsx` — the pivotal change

#### (a) Adopting the responsive margin
```ts
const gutter = useContentGutter();
```
Applied to `header`, `scrollContent`, and `footer` (`paddingHorizontal` is removed from static styles and passed inline), and used in the width calculation below.

#### (b) Width math + hero image height
**Why:** A fixed height of 420 knows nothing about the screen. The marketing rule: **the hero image must not take up more than half of the first screen**, so the user sees the product name and price immediately — this reduces friction, raises trust, and makes scrolling a choice rather than a necessity.

```ts
const FRAME_MAX = 640;
const FRAME_MAX_WIDE = 1040;
const HERO_VIEWPORT_RATIO = 0.5; // upper bound: half the screen on mobile
const HERO_MIN_HEIGHT = 240;

const { width, height } = useWindowDimensions();
const frameWidth = wide ? Math.min(FRAME_MAX_WIDE, width) : Math.min(FRAME_MAX, width);
const innerWidth = Math.max(0, frameWidth - gutter * 2);
const heroWidth = wide ? Math.max(0, (innerWidth - space.xl) / 2) : innerWidth;
const heroHeight = wide
  ? Math.round(Math.min(heroWidth * (5 / 4), 640)) // portrait 4:5 fully inside the column
  : Math.max(
      HERO_MIN_HEIGHT,
      Math.min(Math.round(height * HERO_VIEWPORT_RATIO), Math.round(heroWidth * (5 / 4))),
    );
```
Remove `HERO_MAX_HEIGHT` and the old `contentWidth`. `heroWidth` is also passed to `ProductVisual` as a fixed width (prevents any layout jump `DI §8.1`).

#### (c) Hierarchical vertical rhythm (the essence of "spacing has a psychological character")
**What:** Split `metaBlock` into two units with `space.md (12)` gap between them instead of the flat 4.

```tsx
<View style={styles.metaBlock}>            {/* gap: space.md  — separator between two different units */}
  <View style={styles.identityBlock}>      {/* gap: space.xs  — brand and name are one unit */}
    <Text brand /> <Text title />
  </View>
  <View style={styles.commerceBlock}>      {/* gap: space.xs  — price and availability are one unit */}
    <View style={styles.priceRow}>…</View>
    <Text freshness />
  </View>
</View>
```
**Psychological logic (Proximity principle):** The eye groups what is close and separates what is far. A flat 4px rhythm on everything makes the block feel "stuck and cramped"; a 12 gap between two different units + 4 inside the unit gives an impression of calm and organization without actually adding any extra pixels.

#### (d) Price and availability row
```ts
priceRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
```
**Why:** Remove `space-between` (the direct cause of visual tension in `step_16`) and make the badge **adjacent to the price** so it reads as one phrase: "79 € · in stock". `flexWrap` protects against long prices and Arabic translation.

#### (e) Data honesty — `unknown` state (`DI §8.2`)
**What:** When `availability.status === 'unknown'`, do not show the badge; instead show only the text in a muted Caption font (and the price is already `textMuted`).
```tsx
{item.availability.status === 'unknown' ? (
  <Text style={[styles.caption, { color: theme.textMuted }]}>Price may vary at the store</Text>
) : (
  <AvailabilityBadge status={item.availability.status} />
)}
```
**Do not modify** `AvailabilityBadge.tsx` itself (it is used on the Discover card above the image where a background is needed for contrast) — the modification is confined to the detail page.

#### (f) Option chip: declared touch target + non-color signal (`DI §6.3`, `DI §9`)
- `minHeight` from `40` to **`44`** with `hitSlop={{ top: 2, bottom: 2 }}` ⇒ **effective 48dp** (satisfies `DI §5` and `AGENTS.md` "48 dp / 44 pt"). We prefer a visible target ≥44 over a 36 target with invisible margins (more honest and easier for the user).
- `variantRow`: `gap: touch.gap (8)` + `rowGap: space.md (12)` to avoid touch target overlap on wrap.
- **On selection, add a check icon** inside the chip:
```tsx
{selected ? (
  <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={14} tintColor={theme.onAccentFill} />
) : null}
```
**Why:** `DI §6.3` "Selected: accentFill … **and a check icon**" and `DI §9` forbids relying on color alone to convey state.

#### (g) Wide mode — marketing-driven reordering
**What:** Move the "Similar items" section out of the right column into a **full-width strip below the two columns**, and end the right column with a clear **purchase panel**.

Right column order (wide): Brand → Name → Price+Availability → Verification date → Market alert → Options → Description → **Purchase panel**.
Mobile order **stays as-is** (`DI §11.2`): … → Description → Similar items → Disclosure → Sticky CTA.

```tsx
const similarSection = similarItems.length > 0 ? ( /* same content as the current section */ ) : null;

const details = (
  <>
    {/* identity + commerce + alert + options + description */}
    {wide ? null : similarSection}
    {wide ? purchasePanel : disclosureCaption}
  </>
);
```
And `purchasePanel` (wide only):
```tsx
const purchasePanel = (
  <View style={[styles.purchasePanel, { backgroundColor: theme.surface1 }]}>
    {disclosureCaption}
    {partnerError ? <Text style={[styles.errorText, { color: theme.danger }]}>{partnerError}</Text> : null}
    {visitButton}
  </View>
);
```
```ts
purchasePanel: { borderRadius: radius.card, padding: space.lg, gap: space.md },
similarCardWide: { width: 176 },   // merges with similarCard (144 on mobile) inside the wide strip
```

**Why (marketing + UX angle):**
1. **End the bottom empty space** in `step_16`: the two columns become similar in height, and the full-width "Similar items" strip fills the bottom with useful content instead of whitespace.
2. **Purchase panel**: grouping (disclosure + error + button) in one block with `surface1` color makes the conversion point clear and intentional, and keeps the disclosure adjacent to the button (`DI §8.3`).
3. **Similar items as a wide strip** gives more space and wider cards (176) ⇒ more visible products = a connected browsing path instead of a "dead end".

#### (h) Final frame grid
```tsx
<ScrollView contentContainerStyle={[styles.scrollContent, { paddingHorizontal: gutter }, wide && styles.scrollWide]}>
  <View style={wide ? styles.split : styles.stackBody}>
    <View style={[styles.galleryBox, isUnavailable && styles.dimmedVisual, wide && styles.splitMedia]}>
      {galleryNode}
    </View>
    <View style={wide ? styles.splitBody : styles.stackBody}>{details}</View>
  </View>
  {wide ? similarSection : null}
</ScrollView>
```

#### (i) Related small improvements
- `similarCard`: from `140` to `144` (mobile) and `176` (wide) — similar cards less cramped.
- `footer`: `gap` from `space.xs` to `space.sm` (visible gap between the error message and the button).
- `header`: `paddingVertical` from `space.sm` to `space.xs` — brings the hero image closer to the top (≈8px less before the image), increasing the product's presence.
- Active gallery dot: extends (`width: active ? 20 : 8`) with `accessibilityState={{ selected: active }}` — a non-color shape signal (`DI §9`).

---

## 5. Assumptions and Decisions

| # | Decision | Reason / Reversibility |
|---|---|---|
| 1 | **Discover is not touched**: `FEED_GUTTER` stays `space.xl (24)` on mobile | The "pull-to-refresh stage" margin in Discover is not a reading margin, but a device that suggests pulling — narrowing it to 16 brings back the problem I complained about earlier ("no space … the card breathes"). The unified rule (16/24) applies to **content surfaces** (detail, and any later reading screens). A declared exception, and changing it is one line if you wish. |
| 2 | Margin = 16 on mobile even though Discover is at 24 | `DI §5` literally states: "Screen side margin = 16". Mobile for detail = a feeling of fullness and focus. |
| 3 | Option chip 44 visible, not 36 as in `DI §6.3` | `DI §6.3` applies to filter chips; 44 visible agrees with `DI §5`, `DI §9`, and `AGENTS.md` better than 36 + invisible touch area. |
| 4 | We do not add Skeleton/Loading | The demo catalog is synchronous (`useDemoCatalog`), and there is no actual loading path — adding it would be dead code. |
| 5 | We do not modify the shared `AvailabilityBadge.tsx` | It is used on the Discover card above the image where a background is necessary for contrast; the modification is confined to the detail page. |
| 6 | No edits to `Docs/**` | `AGENTS.md` forbids it unless explicitly requested; fixing `surface1` made **the code** follow the identity, not the reverse. |
| 7 | Import from `@/theme/tokens` in `layout.ts` | Avoid pulling the theme provider into a layout module; no import cycle. |

**Deferred (outside this pass, intentional):**
- **Horizontally swipable image gallery:** all demo catalog products have `gallery_urls: []` ([demoCatalog.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/catalog/model/demoCatalog.ts#L24)) ⇒ `gallery.length === 1` always, so swiping **cannot be verified** now. To be implemented when data with a multi-image gallery is available (with `1/5` as in `DI §11.2`).
- **Option chip color transition at 150ms (`DI §7` motion table):** deferred because animating the chip background alone creates a moment where black text on a dark background becomes unreadable (150ms), and animating the text color with it requires a more complex worklet pattern. The current signal (check icon + haptic) is sufficient and correct.
- **Snackbar/Undo for save:** saving on the detail page has an immediate haptic from the store; adding Undo is an unwanted scope expansion.

---

## 6. Verification Steps

1. **Static check** (PowerShell environment — `npx`/`node` outside PATH):
   ```powershell
   & "C:\Program Files\nodejs\node.exe" ".\node_modules\eslint\bin\eslint.js" "src"
   & "C:\Program Files\nodejs\node.exe" ".\node_modules\typescript\bin\tsc" --noEmit
   ```
   Expected: `exit 0` for both.
2. **Visual check — mobile:** `npx expo start` then open `/product/<id>`:
   - Hero image ≤ half the screen height, and the name and price are visible without scrolling.
   - Brand/name gap = 4, and between the identity unit and the price unit = 12.
   - Badge adjacent to the price (no gap), and the selected option chip carries a check icon.
   - Keyboard/scrolling works properly, and the sticky footer is above the page indicator.
3. **Visual check — wide view (web ≥ 768px):** `npx expo start --web` then enlarge the window:
   - Side margin = 24, the two columns are similar in height, and the Similar items strip spans the page width below them.
   - `surface1` purchase panel at the end of the right column with the disclosure directly above the button.
4. **Both light and dark modes** + **text scaling 200%** (`DI §9`) to ensure the layout does not break.
5. **RTL/Arabic:** no new `left/right` properties (all additions use `start/end` or logical properties).

---

## 7. Implementation Order

1. `src/lib/layout.ts` — `useContentGutter()`.
2. `src/theme/tokens.ts` — light `surface1`.
3. `useProductDetailViewModel.ts` — `haptic.select()`.
4. `ProductDetailView.tsx` — margin ← width math ← rhythm ← price row ← `unknown` state ← option chip ← wide layout ← small touches.
5. Run lint + tsc, then visual check (mobile + wide).
