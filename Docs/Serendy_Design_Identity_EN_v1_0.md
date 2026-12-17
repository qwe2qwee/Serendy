# SERENDY — Design Identity & Visual System

## Visual Identity and Design Document for the Serendy App

**Version:** 1.0 (English edition, translated from the Arabic v1.0)
**Companion document:** `Serendy_MVP_Product_Blueprint_AR_v1_3.md` (referred to here as **MB**)
**Prepared:** December 17, 2026
**Purpose:** A single reference for color and design, used by the designer, the mobile engineer (React Native + Expo), and any coding agent building the interfaces, so that screens come out consistent and fast to decide on.
**Covers:** Color, typography, spacing and shape, components, motion and gestures, imagery, accessibility, RTL, screen wireframes, and a copy-ready design tokens file.

> **Accuracy note:** The four colors in section 3.1 are **confirmed by the owner** (copied directly from the Serendy website). I could not verify them automatically because the site blocks automated access (see MB section 15). Everything else in this document carries one of the tags below and is not official identity until approved.

## Classification Key

| Tag | Meaning |
|---|---|
| **[Confirmed]** | An explicit decision by the owner |
| **[Derived]** | Computed by a documented rule from the confirmed colors; adjustable |
| **[Proposal]** | A recommendation based on research and published practice (section 14) |
| **[Open]** | Needs a decision before implementation (section 15) |

---

## Contents

1. Quick summary
2. Design principles
3. Color system
4. Typography
5. Spacing, shape, and elevation
6. Components
7. Motion, touch, and gestures
8. Imagery and honesty in data display
9. Accessibility
10. Languages and RTL
11. Screen wireframes
12. Design tokens (copy-ready)
13. Common mistakes to avoid
14. Research summary and sources
15. Open decisions
16. Pre-handoff checklist for any screen

---

## 1. Quick Summary

1. The color identity is four colors only: **Lime `#C8FF3D`**, **Light Slate `#E2E8F0`**, **White `#FFFFFF`**, and **Black `#000000`**. Every other shade is derived from them by a written rule.
2. The design is **dark-first**: Black for backgrounds, Slate for text, Lime as a short signal (buttons, active state, save). Lime never exceeds roughly 10% of any screen's area.
3. **Lime is never used as text, an icon, or a border on White or Slate.** Its contrast is only 1.18:1 and 1.05:1 (the minimum is 4.5:1 for text and 3:1 for UI elements).
4. In light mode, **"active" means a black capsule with Lime content** (17.83:1 contrast).
5. Surfaces are separated by tonal layers, not by shadows or heavy borders.
6. The image is the hero and the interface steps back. Cards are visual-first (MB 5.2).
7. Every swipe gesture always has a **visible button alternative**.
8. Price and availability are never shown as fresh unless verified (MB 5.1).
9. The design is RTL-ready from day one, even if launch languages are LTR.
10. A complete tokens file is in section 12.

---

## 2. Design Principles

Derived from the product goal in MB (fast discovery, a daily habit, purchase at the partner store). **[Proposal]**

| Principle | Practical meaning |
|---|---|
| **The product is the hero** | Large images, less text, a quiet interface. Any element that does not serve discovery, saving, or going to the store is shrunk or removed. |
| **Speed is felt** | Instant response, immediate placeholders, short motion. The design itself is part of performance (MB section 9). |
| **Lime is a signal, not decoration** | It appears where the app wants the user to look, tap, or know something is active. If it appears everywhere, it loses its meaning. |
| **Honesty** | Price, availability, and affiliate links are shown clearly and truthfully, never embellished (MB 5.10). |

---

## 3. Color System

### 3.1 Confirmed Colors **[Confirmed]**

| Name | HEX | RGB | Approved role |
|---|---|---|---|
| **Lime Green** | `#C8FF3D` | 200, 255, 61 | Primary accent; the active/selected element |
| **Light Slate** | `#E2E8F0` | 226, 232, 240 | Secondary surface in light mode; text color in dark mode |
| **White** | `#FFFFFF` | 255, 255, 255 | Primary light background |
| **Black** | `#000000` | 0, 0, 0 | Primary dark background |

Note: `#E2E8F0` matches the `slate-200` step of the well-known Slate family (Tailwind), so we derive secondary text shades from that same family without leaving it.

### 3.2 Contrast Matrix (computed with the WCAG formula)

Reference thresholds: 4.5:1 for normal text; 3:1 for large text and UI elements and icons (WCAG 2.2).

| Foreground | Background | Ratio | Verdict |
|---|---|---|---|
| Lime | Black | **17.83:1** | Excellent |
| Black | Lime | **17.83:1** | Excellent (button text) |
| Slate | Black | **17.03:1** | Excellent (dark-mode text) |
| White | Black | 21.0:1 | Excellent, but avoid pure-white paragraphs (section 3.9) |
| Black | Slate | 17.03:1 | Excellent |
| White | Lime | 1.18:1 | **Forbidden** |
| **Lime** | **White** | **1.18:1** | **Forbidden** as text, icon, or border |
| **Lime** | **Slate** | **1.05:1** | **Forbidden** |
| Slate | White | 1.23:1 | Slate is a surface, not text on white |

Bottom line: Lime works **on black only** as text or an icon, and works **as a background** as long as the content on top is black.

### 3.3 Derived Shades **[Derived]**

The rule: mix Slate over Black (dark) or over White (light) at fixed percentages. This gives a near-neutral ramp with a faint cool tint that fits Slate, and applies the "higher surface is lighter" idea without shadows.

**Dark mode**

| Token | HEX | Rule | Use | Contrast vs Black |
|---|---|---|---|---|
| `bg` | `#000000` | Confirmed Black | Screen background | — |
| `surface1` | `#101011` | Slate 7% over Black | Cards, bottom sheets | 1.10 |
| `surface2` | `#202022` | Slate 14% over Black | Fields, chips, image placeholder | 1.29 |
| `surface3` | `#2D2E30` | Slate 20% over Black | Pressed state, highest layer | 1.55 |

**Light mode**

| Token | HEX | Rule | Use |
|---|---|---|---|
| `bg` | `#FFFFFF` | Confirmed White | Screen background |
| `surface1` | `#F1F4F8` | Slate 50% over White | Cards, secondary sections |
| `surface2` | `#E2E8F0` | **Confirmed Light Slate** | Fields, chips, placeholder |
| `surface3` | `#CBD1D8` | Slate with 10% black | Pressed state |

**Derived Lime shades**

| Token | HEX | Rule | Use | Contrast note |
|---|---|---|---|---|
| `lime` | `#C8FF3D` | Confirmed | The base | — |
| `limePressed` | `#AAD934` | Lime with 15% black | Pressed state | Black text on it: 12.68:1 |
| `limeDim` | `#8CB22B` | Lime with 30% black | Large areas or low-light contexts (section 13) | Black text on it: 8.52:1 |
| `limeTint` | `#181F07` | Lime 12% over Black | Subtle selected background in dark | Lime on it: 14.4:1 |

**Secondary text (from the Slate family)**

| Token | Dark | Light | Contrast |
|---|---|---|---|
| `textMuted` | `#94A3B8` | `#475569` | Dark: 8.19 on bg, 6.34 on surface2, 5.30 on surface3. Light: 7.58 on bg, 6.87 on surface1, 6.15 on surface2 |
| `borderStrong` (field and component borders) | `#64748B` | `#64748B` | Dark: 4.41 on bg. Light: 4.76 on bg, 4.31 on surface1 (both above 3:1) |

### 3.4 Semantic Color Tokens

Use these names in code and design, never raw HEX values.

| Token | Dark | Light | Use |
|---|---|---|---|
| `bg` | `#000000` | `#FFFFFF` | Screen background |
| `surface1/2/3` | Section 3.3 | Section 3.3 | Layers |
| `textHeading` | `#FFFFFF` | `#000000` | Headings, price |
| `textBody` | `#E2E8F0` | `#000000` | Body text |
| `textMuted` | `#94A3B8` | `#475569` | Secondary text |
| `accentFill` | `#C8FF3D` | `#000000` | Primary button and active-element background |
| `onAccentFill` | `#000000` | `#C8FF3D` | Content on top of `accentFill` |
| `accentFillPressed` | `#AAD934` | `#262626` | Pressed state of `accentFill` |
| `accentText` | `#C8FF3D` | `#000000` | Brand-emphasis text/icon (Lime in dark only) |
| `accentOnImage` | `#C8FF3D` | `#C8FF3D` | "Saved" icon over an image with a scrim |
| `focusRing` | `#C8FF3D` | `#000000` | 2px focus ring |
| `borderStrong` | `#64748B` | `#64748B` | Field borders (3:1 or more) |
| `divider` | `#2D2E30` | `#E2E8F0` | Decorative dividers only |
| `danger` | `#FF5A5F` | `#B42318` | Error text only (section 3.8) |

**Light-mode inversion rule [Proposal]:** In dark mode the active element is Lime with black content. In light mode it becomes **black with Lime content**. The brand stays present in both modes without ever putting Lime on white.

### 3.5 Rules for Using Lime

**Do:**

- Use it for the screen's most important action (Visit store, Send, Confirm): **one primary action per screen**.
- Use it for the active state: bottom tab, selected chip, enabled toggle.
- Use it for the "saved" icon over a product image and for the voice-recording indicator.
- Use it as a background behind black text (a "New" badge, for example).

**Don't:**

- No Lime text, icon, or border on White or Slate.
- No white text on Lime.
- No large Lime background areas in dark mode (it strains the eyes in dim light); use `limeDim` or shrink the area.
- Don't use it as a success color or any other status color. It is the brand color, not a state color.
- Don't pair it with other neon colors. The identity has one distinctive color.

### 3.6 States

| State | Dark | Light |
|---|---|---|
| **Selected/active** | `#C8FF3D` background + black content + a selection icon | `#000000` background + Lime content + a selection icon |
| **Pressed** | `accentFillPressed` or `surface3` | `accentFillPressed` or `surface3` |
| **Focus** | 2px Lime ring with a 2px offset | 2px black ring with a 2px offset |
| **Disabled** | `surface2` + `textMuted` text at 50% opacity | `surface2` + `textMuted` text at 50% opacity |

**Rule:** Never rely on color alone to show state. Always add an icon (a check mark, for example), a change in font weight, or a change in shape (filled versus outlined icon).

### 3.7 Overlay on Images (Scrim)

Because text appears over partner images of varying brightness (possibly pure white):

- A gradient from transparent to `rgba(0,0,0,0.75)` covering about the bottom 45% of the image.
- The text zone has a black opacity of at least 0.6.
- White text on top of the scrim. Verify it on product shots with white backgrounds before approving.

### 3.8 Error Colors **[Open]**

The agreement was no extra colors for now. But states like Network error and Transcription failed (MB 5.1 and 5.5) need a clear signal. The minimal proposal:

- **One Danger color** for text and icons only: `#FF5A5F` in dark (6.88:1 on Black) and `#B42318` in light (6.57:1 on White).
- No success color and no warning color. Those are expressed through icon, text, and neutrality.
- Availability and unavailability do not use status colors: "Unavailable" is shown in `textMuted` with an icon and an explicit word.

### 3.9 The Pure Black Decision **[Confirmed] with safeguards [Proposal]**

Black `#000000` is the confirmed brand color, so it remains the dark-mode background. But designer discussions and official guidance warn about two problems with pure black: **smearing** on OLED screens during scrolling, and **halation** (bright white text bleeding on black). Material recommends a dark gray such as `#121212`, while Apple uses a black base with elevated layers. The safeguards we adopt:

1. Build elevation with the `surface1/2/3` layers, not shadows.
2. Reading text is `textBody = #E2E8F0`, not white; white is for headings and prices only.
3. No long paragraphs of pure white text on black.
4. Test scrolling on real OLED devices (iPhone and Samsung) before Beta.
5. If smearing appears, change dark `bg` to `#0A0A0A` with a one-line edit in the tokens; Black remains the logo and brand color.

An Android note: reports from Reddit users (relayed by Android Authority) said the Samsung One UI 8.5 update produced a mix of blacks and grays in many apps because of conflicting dynamic system colors. So **we use explicit tokens and do not depend on Material You dynamic colors.**

---

## 4. Typography

**Status: [Open].** I have no evidence of Serendy's actual fonts. Open serendy.ai and check the fonts in the browser developer tools before approving anything here.

### 4.1 Suggested Choice **[Proposal]**

| Writing system | Suggested font | Why |
|---|---|---|
| Latin (EN/FR/DE/NL) | **Inter** | Fully supports European accented characters; excellent on small screens |
| Arabic | **Noto Sans Arabic** | Broad support, and recommended by RTL sources (Google and Apple also ship strong Arabic system fonts) |

Test the pair together at weights 400 and 600 before approving, and watch baseline alignment between the two languages in mixed lines. To simplify the MVP, use the **system font** (SF Pro / Roboto) and change it once the identity is confirmed.

### 4.2 Type Scale (sp) **[Proposal]**

| Role | Size/Line height | Weight | Where used |
|---|---|---|---|
| Display | 28/34 | 700 | Large screen headings, empty states |
| Title | 22/28 | 700 | Price on the detail page, section headings |
| Headline | 17/24 | 600 | Product name on the card |
| Body | 15/22 | 400 | Descriptions and text |
| Label | 13/18 | 600 | Small buttons, chips, tabs |
| Caption | 12/16 | 400 | Store, last-verified time, disclosure |

Rules:

- **Price** at weight 600 with tabular-width numerals (`tabular-nums`) so digits do not jiggle.
- **Arabic:** increase line height by about 10 to 15% (for example Body 15/26), because tall letterforms and diacritics need room.
- **No text smaller than 12sp.**
- Layouts must survive text scaled to **200%** without clipping or overlap (WCAG 1.4.4). Set `maxFontSizeMultiplier` on narrow card elements (for example 1.3) and test everything else at full scale.
- The card title is two lines at most, with an ellipsis at the end.

---

## 5. Spacing, Shape, and Elevation

**[Proposal]**, and check the website's actual shapes (button and card corners) before approving.

| Element | Value |
|---|---|
| Base grid | 4pt: `4, 8, 12, 16, 20, 24, 32, 48` |
| Screen side margin | 16 |
| Card and sheet corner radius | 24 |
| Button corner radius | 16 (or a full pill; final shape decision is open) |
| Field corner radius | 12 |
| Chips | Full pill |
| Minimum touch target | **44×44pt (iOS)** and **48×48dp (Android)** |
| Gap between touch elements | 8 at least |
| Primary button height | 52 to 56 |

**Elevation:** Expressed by layer (`surface1`, then `surface2`, then `surface3`), not by shadow. In light mode only, a very soft shadow is acceptable for floating elements (sheet, snackbar).

**Safe areas:** Use `react-native-safe-area-context` for all edges, and keep bottom buttons above the home indicator.

---

## 6. Components

Linked to the screens in MB section 5. **[Proposal]**

### 6.1 Discover Card (the main card)

| Element | Specification |
|---|---|
| Image | 4:5 ratio, `cover`, corner radius 24. For products with transparent backgrounds: `contain` over `surface2` |
| Scrim | Section 3.7 |
| First line | Brand · Store name, as Caption in white at 80% |
| Name | White Headline, two lines at most |
| Price | White Title with tabular numerals, currency beside it |
| Availability | A small badge, only when reliable verification exists (section 8) |
| Save button | A 48 circle with a 40% black background and a white icon; in the "saved" state it becomes filled with `accentOnImage` |

The card stays uncluttered. The goal is fast discovery (MB 5.2).

### 6.2 Buttons

| Type | Dark | Light | Use |
|---|---|---|---|
| **Primary** | Lime background + black text | Black background + Lime text | The most important action (Visit store, Send) |
| **Secondary** | `surface2` + `textBody` text | `surface2` + black text | A secondary action |
| **Ghost/Text** | `textBody` text, no background | Black text | Cancel, skip |
| **Icon (circular)** | `surface2` | `surface2` | Save, skip, share |

One Primary button per screen. Text weight 600, at Label or Body size.

### 6.3 Chips and Filters

- Unselected: `surface2` with `textBody` text.
- Selected: `accentFill` with `onAccentFill` content **and a check icon**.
- Height 36 with an expanded touch area up to 44.

### 6.4 Bottom Tab Bar

- Dark: the active icon is Lime and its label is Lime; the rest are `textMuted`.
- Light: a black capsule behind the active icon, with Lime content.
- The active tab is also identified by a filled icon and a heavier font weight, not color alone.
- Maximum 4 tabs: Discover, Saved, Assistant (and Search if it is not placed at the top).

### 6.5 Search and Voice (MB 5.4 and 5.5)

- A field using `surface2` with a `borderStrong` border on focus, and a microphone icon with a 48 touch target.
- **Voice Sheet:** a large circular record button (Lime in dark), waveform bars in Lime over `surface1`, and an editable text field before sending.
- Required states: Permission denied, No speech, Cancelled, Failed, Unsupported language, Offline. Each state has an icon, clear text, and a single button.

### 6.6 Assistant (MB 5.6)

- User message: `surface3` in dark, `surface2` in light. Assistant message has no bubble (direct text).
- Lime only for the send button and suggestion chips, not for message bubbles.
- Product results appear as horizontal mini cards. Price and availability data come from the catalog and carry the same labeling as section 8, **and the model does not write them itself.**

### 6.7 Empty, Error, and Loading States

| State | Design |
|---|---|
| **Loading** | Skeleton in `surface2` shimmering toward `surface3`; static with Reduce Motion |
| **Empty** | A line icon + Title + one line + one Primary button |
| **Network error** | Icon + heading text in `danger` color only + a "Try again" button |
| **Image failed** | `surface2` background + an image icon + the product name and price stay visible (MB 5.1) |
| **No more items** | A calm message + a suggestion (change the filter or search) |
| **Product unavailable** | Dim the card + "Unavailable" text + suggested alternatives |

### 6.8 Snackbar and Undo

When a product is unsaved or any reversible action happens, a Snackbar appears at the bottom with an **Undo** button for a few seconds.

### 6.9 Bottom Sheets and Dialogs

`surface1` with a top corner radius of 24 and a drag handle; never use a white sheet inside a dark app. The screen behind is dimmed with `rgba(0,0,0,0.6)`.

---

## 7. Motion, Touch, and Gestures

### 7.1 What the Swipe Means **[Open]**

MB 4.3 asks for the direction semantics to be settled in design before building. The two options:

| Option | Description | Pros | Cons |
|---|---|---|---|
| **A (my recommendation for the MVP)** | **Vertical** swipe: up = next. Tap = details. Saving is a visible button | Direction-neutral in RTL and needs no left/right decision | Less familiar than the Tinder pattern |
| **B** | A horizontal stack: one direction to skip, one to save | Familiar and direct | Needs a clear mirroring rule in RTL, and ties to meanings (like/reject) that are not settled |

In both cases, discovery alone is not enough. One expert quoted in a Digiday report criticized swipe-style shopping apps, arguing that a product cannot speak for itself the way a person does on a dating app, and that such apps need functionality beyond discovery. That agrees with MB: save, search, an assistant, and a store link around the feed.

### 7.2 An Alternative for Every Gesture (mandatory)

- A **Next** button and a **Save** button are always visible below the card, even when the gesture works.
- WCAG 2.2 requires a single-pointer alternative for any dragging movement (SC 2.5.7 Dragging Movements), and swipe accessibility guidance recommends visible buttons, 48 touch targets, and gaps of at least 8.
- First run only: a one-time instructional hint (a light movement of the first card with short text), because hidden gestures are missed by new users.

### 7.3 Starting Gesture Numbers

Start with the common defaults in React Native libraries for this pattern: an activation threshold of about **30% of the screen dimension** and a velocity of about **800**, and render only two or three cards at a time. Then tune on real devices. **[Proposal]**

### 7.4 Motion Durations

| Event | Duration | Note |
|---|---|---|
| Button press | 80 to 120 ms | Scale to 0.97 |
| Chip selection | About 150 ms | Color swap + icon |
| Card exit after a swipe | 250 to 300 ms | Spring |
| Screen transition | 250 to 300 ms | |
| Skeleton | 1.2 to 1.5 s | Loop |

Implement motion with `transform` and `opacity` only, running on the UI thread through Reanimated and Gesture Handler. That is what Expo app case studies rely on to reach 60fps.

### 7.5 Reduce Motion

When the user enables reduced motion in the system: replace motion with a fade of no more than 150 ms, stop the shimmer, and remove any parallax or visual shaking.

### 7.6 Haptics

- **Yes:** Light on save and unsave, on voice recording start/stop, and a gentle notification on error.
- **No:** on every tap or every swipe. Overuse destroys the meaning (a common practice in Expo guides).
- Never make any information depend on vibration alone.

---

## 8. Imagery and Honesty in Data Display

### 8.1 Loading **[Proposal]**

- Use `expo-image` (caching, placeholder, a 200 ms fade transition) instead of the base `Image`.
- The placeholder is a Blurhash or a dominant color from the catalog, otherwise `surface2`.
- Always set image dimensions to avoid layout jumps, and prefetch the next two or three cards (MB 9.1).
- Card ratio is 4:5 (one of the common ratios for swipe cards built on product feeds, alongside 1:1).

### 8.2 Displaying Price and Availability (MB 5.1)

| Data state | Display |
|---|---|
| Recently verified | Price in normal style + an "In stock" badge + "Last checked: X ago" on the detail page |
| Not verified | Price in `textMuted` + the text "Price may vary at the store", **with no availability badge** |
| Unavailable | The text "Unavailable" with an icon + suggested alternatives |
| Not available in the user's market | Hide the product or show "Not available in your country" (MB 5.10) |

### 8.3 The Partner and the Hand-off to the Store

- The store name is always visible on the card and on the detail page.
- The **Visit store** button carries an exit icon (↗) and text making clear that purchase happens outside the app.
- **Affiliate disclosure:** a Caption line near the button. The legal wording is **[Open]** and is reviewed per target market (MB 5.10).

### 8.4 Image Rights

Partner image colors are not edited, and images are not cropped in a way that changes the product. The partner's terms are the reference (MB 5.10 and 13).

### 8.5 Similar Products

Add a horizontal "Similar items" row on the detail page. Baymard's research on shopping-app UX indicates that showing relevant alternatives reduces repeated back-and-forth between pages. In the MVP the same category is enough, to be replaced later by visual similarity (MB 5.7).

---

## 9. Accessibility

| Item | Requirement |
|---|---|
| Text contrast | 4.5:1 for normal text, 3:1 for large text (WCAG 1.4.3) |
| Element contrast | 3:1 for icons, field borders, and states (WCAG 1.4.11) |
| Focus | A clear 2px ring with a contrast of 3:1 or more |
| Color alone | Forbidden for state; add an icon, text, or shape (WCAG 1.4.1) |
| Touch size | 44pt iOS and 48dp Android, with an 8 gap |
| Dragging alternative | Visible buttons for every gesture (SC 2.5.7) |
| Screen reader | `accessibilityLabel` and `accessibilityRole` on every icon; the save button announces its state ("Save product" / "Remove from saved"); the card is read as one unit: name, brand, price, store |
| Text scaling | Layout intact up to 200% |
| Reduce Motion | Honor the system setting (section 7.5) |
| Flashing | No more than 3 times per second |
| Voice | A text alternative always (text search and editing after transcription) |
| Lime | Never alone carries any information; contrast is computed above |

---

## 10. Languages and RTL

### 10.1 Current Situation

The exact launch languages are not announced (MB 5.12). The inference from the markets (France, Switzerland, Belgium) is that they are LTR languages: French, German, Dutch, and English. But MB question 13 leaves the language of the internal demo open, so if the demo is in Arabic, RTL is needed immediately. That is why **we build RTL-ready from the start**: it costs far less now than rebuilding later.

### 10.2 What Mirrors and What Does Not

| Mirrors | Does not mirror |
|---|---|
| Horizontal layout order and text alignment | Numerals (always written left to right) |
| Back and forward arrows and directional icons | Phone numbers and mathematical expressions |
| Progress bars and carousel indicators | Media playback buttons |
| Navigation transitions (the slide) | Images and the logo |
| Row item order in lists | The price block (currency symbol + number) |

Icons that contain text or numbers need manual handling. The principle is that mirroring is **not a simple flip**: it distinguishes what depends on reading direction from what does not.

### 10.3 Numerals and Prices

- Pick one numeral system and stay with it. Mixing is among the most common mistakes in Arabic interfaces. Spotify adopted Western digits (0-9), which suits EUR and CHF prices. **[Open]**
- Format prices with `Intl.NumberFormat` per locale (MB 5.12), and isolate the price directionally inside Arabic text so the symbol and number do not swap order.

### 10.4 For the Developer

- Use logical properties (`marginStart`, `paddingEnd`, `start/end`) instead of `left/right`. Write styles LTR first, and check `isRTL` only for what the engine does not mirror (icon transforms, the Arabic font, numerals).
- Test RTL on iOS and Android together, and review Arabic text **visually on the device**, not only in the files.
- The vertical swipe (Option A in 7.1) is direction-neutral, so it needs no mirroring rule.

---

## 11. Screen Wireframes

Illustrative wireframes in English to avoid direction mixing. In RTL the horizontals mirror. The screen table links to MB sections, and priority follows MB section 8.

| Screen | MB section | Design note |
|---|---|---|
| Discover Feed | 5.1 and 5.2 | The core. A 4:5 card, visible buttons |
| Product Detail | 5.3 | Images, optional variants, availability and verification date |
| Search / Results | 5.4 | A field, filter chips, a "no results" state |
| Voice Sheet | 5.5 | A bottom sheet, all six states |
| Assistant | 5.6 | A conversation + mini cards |
| Saved | 5.8 | A two-column grid, an Undo snackbar |
| Settings | 5.9, 5.12, 5.14 | Language, currency, notifications, account deletion, privacy |

### 11.1 Discover Feed

```text
┌──────────────────────────────────┐
│  Serendy                 (Q) (Mic)│  top bar: logo + search + voice
│ ┌──────────────────────────────┐ │
│ │                              │ │
│ │        Product image         │ │
│ │           (4:5)              │ │
│ │                              │ │
│ │▒▒▒▒▒▒▒▒▒▒ scrim ▒▒▒▒▒▒▒▒▒▒▒▒▒│ │
│ │ Brand · Store                │ │
│ │ Product name (2 lines max)   │ │
│ │ €79.00            ✓ In stock │ │
│ └──────────────────────────────┘ │
│   ( Next )   ( ♥ Save )   [Visit store ↗]  │
│ ──────────────────────────────── │
│  Discover      Saved     Assistant│  bottom nav (active = lime / black pill)
└──────────────────────────────────┘
```

### 11.2 Product Detail

```text
┌──────────────────────────────────┐
│  ‹ Back                      ♥   │
│ ┌──────────────────────────────┐ │
│ │       Image gallery  1/5     │ │
│ └──────────────────────────────┘ │
│  Brand                           │
│  Product name                    │
│  €79.00   Verified 2h ago        │
│  [S] [M] [L]   (variants, optional)
│  Short description ...           │
│  Similar items  →                │
│  Affiliate disclosure (Caption)  │
│ ──────────────────────────────── │
│  [ Visit store ↗ ]  sticky CTA   │
└──────────────────────────────────┘
```

### 11.3 Voice Sheet

```text
┌──────────────────────────────────┐
│            ───  (handle)         │
│   "black bag under 80 euros"     │  editable transcript
│   ▂▃▅▇▅▃▂▃▅▇▅▃▂  waveform (lime) │
│            ( ● Stop )            │
│   [ Edit ]            [ Search ] │
└──────────────────────────────────┘
```

---

## 12. Design Tokens (Copy-Ready)

A `theme/tokens.ts` file for an Expo app. The confirmed colors are in `brand`, and everything else is derived as in section 3.

```ts
// theme/tokens.ts — Serendy Design Tokens v1.0
import { useColorScheme } from 'react-native';

export const brand = {
  lime: '#C8FF3D',   // [Confirmed]
  slate: '#E2E8F0',  // [Confirmed]
  white: '#FFFFFF',  // [Confirmed]
  black: '#000000',  // [Confirmed]
} as const;

const dark = {
  bg: '#000000',
  surface1: '#101011',
  surface2: '#202022',
  surface3: '#2D2E30',
  textHeading: '#FFFFFF',
  textBody: '#E2E8F0',
  textMuted: '#94A3B8',
  accentFill: '#C8FF3D',
  onAccentFill: '#000000',
  accentFillPressed: '#AAD934',
  accentText: '#C8FF3D',
  accentOnImage: '#C8FF3D',
  limeDim: '#8CB22B',
  limeTint: '#181F07',
  focusRing: '#C8FF3D',
  borderStrong: '#64748B',
  divider: '#2D2E30',
  danger: '#FF5A5F',
  scrim: 'rgba(0,0,0,0.75)',
  overlay: 'rgba(0,0,0,0.6)',
};

export type Theme = Record<keyof typeof dark, string>;

const light: Theme = {
  bg: '#FFFFFF',
  surface1: '#F1F4F8',
  surface2: '#E2E8F0',
  surface3: '#CBD1D8',
  textHeading: '#000000',
  textBody: '#000000',
  textMuted: '#475569',
  accentFill: '#000000',        // Light: active = black with Lime content
  onAccentFill: '#C8FF3D',
  accentFillPressed: '#262626',
  accentText: '#000000',        // No Lime text on white
  accentOnImage: '#C8FF3D',     // Over a scrim only
  limeDim: '#8CB22B',
  limeTint: '#F1FFCE',          // Decorative only; content on top is black
  focusRing: '#000000',
  borderStrong: '#64748B',
  divider: '#E2E8F0',
  danger: '#B42318',
  scrim: 'rgba(0,0,0,0.75)',
  overlay: 'rgba(0,0,0,0.6)',
};

export const themes = { dark, light } as const;

// Dark-first: any value other than 'light' (including null) returns dark
export function useTheme(): Theme {
  return useColorScheme() === 'light' ? light : dark;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { input: 12, button: 16, card: 24, pill: 999 } as const;
export const touch = { min: 48, gap: 8 } as const;

export const type = {
  display:  { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title:    { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  body:     { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  label:    { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  caption:  { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const;
```

Usage rules: no raw HEX in components, only `useTheme()`. Any new color goes through this file after approval.

---

## 13. Common Mistakes to Avoid

Drawn from designer discussions and practitioner articles (section 14).

| Mistake | Why | Alternative |
|---|---|---|
| The "black + neon + frosted glass" template | A developer on DEV Community described it as a look repeated across AI-generated sites, and it reads as generic | Let type, spacing, and imagery be the identity, and keep Lime a rare signal |
| Lime everywhere | It loses its meaning and breaks the "one signal per screen" rule | One Lime action per screen |
| Large Lime backgrounds in dark | Users of major platforms complained about near-neon colors in dark mode because they hurt in dim lighting | Small areas, or `limeDim` |
| Lime on white | 1.18:1 contrast | Black with Lime content |
| Pure white paragraphs on pure black | Halation and eye strain | `textBody = #E2E8F0` |
| Separating surfaces with borders in dark | Borders are either invisible or heavy | `surface1/2/3` layers |
| A gesture with no alternative | Excludes people with motor impairments and screen-reader users | Visible buttons (section 7.2) |
| Haptics on every touch | They lose their value | Save and recording only |
| Relying on dynamic system colors | Conflicts with vendor palettes (the Samsung case) | Explicit tokens |
| Mirroring everything in RTL | Breaks numerals and media controls | Section 10.2 |
| Showing unverified price or availability | Violates MB 5.1 and harms trust | Section 8.2 |

---

## 14. Research Summary and Sources

**Honesty note:** I tried to target Reddit threads and design forums directly, but the search engine mostly returned Dribbble galleries and landing pages, so I did not get the Reddit threads themselves (apart from reports about Reddit relayed by news sites). So I assembled this from **practitioner communities** (DEV Community, UX Collective, the Discord support community, technical blogs) and from **official guidance** (W3C, Material, Apple). Community sources are a practitioner's opinion, not a standard; I used them as indicators and used the official standards as the basis for the numbers. Reviewed December 17, 2026.

| Topic | Source | Type | Takeaway (in our words) | Applied in |
|---|---|---|---|---|
| Contrast limits | [W3C: Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast) | Official standard | UI components and their states need at least 3:1 against what surrounds them | 3.2, 9 |
| Contrast limits | [W3C WCAG 2.2: What's New](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) | Official standard | 2.2 adds alternatives for dragging movements and conditions for focus | 7.2, 9 |
| Touch targets | [Visa Accessibility: Mobile Visual](https://design.visa.com/global-accessibility-requirements/mobile/visual) | Company guide | 48×48dp on Android and 44×44pt on iOS as a minimum | 5, 9 |
| Black in dark mode | [Material: Dark theme](https://m2.material.io/design/color/dark-theme) | Official guidance | Use dark gray to show elevation, and higher surfaces are lighter | 3.3, 3.9 |
| Black in dark mode | [Inkbot Design: Dark Mode 2026](https://inkbotdesign.com/dark-mode/) | Practitioner article | Pure black causes smearing on OLED and halation with bright white | 3.9 |
| Black in dark mode | [LookUp Design: Dark Theme for OLED](https://medium.com/lookup-design/designing-a-dark-theme-for-oled-iphones-e13cdfea7ffe) | Designer article | A value very close to black is enough to prevent smearing, and the battery difference is small | 3.9 (the `#0A0A0A` option) |
| Neon in dark mode | [DEV: Neon Aesthetics](https://dev.to/raxxostudios/neon-aesthetics-in-web-design-beyond-the-trend-2ako) | Practitioner article | One primary neon color, and check its contrast because many neons fail on dark | 3.5 |
| Neon in dark mode | [DEV: Dark Mode That Doesn't Look AI](https://dev.to/raxxostudios/dark-mode-design-that-doesnt-look-ai-2cn3) | Practitioner article | Contrast is a currency spent deliberately, and typography carries a dark interface more than color does | 2, 13 |
| Lime on black | [Anduril design system (skills.sh)](https://skills.sh/adisinghstudent/anduril/anduril) | Community documentation of a design system | A Lime/Black system confines Lime to dark, bans it on light, and sets one distinctive color per screen | 3.5 (not an official Anduril source) |
| Eye comfort | [Discord Support: UI Feedback](https://support.discord.com/hc/en-us/community/posts/1500001064822-New-Discord-UI-Feedback) | User forum | A complaint about a bright near-neon color in dark mode being painful in dim rooms | 3.5, 13 |
| Samsung devices | [Android Authority: One UI 8.5](https://www.androidauthority.com/one-ui-8-5-update-dark-mode-broken-workaround-3670571/) | Report on Reddit threads | Dark mode got mixed with gray shades because of dynamic system colors | 3.9 |
| Dark UI in general | [Toptal: Dark UI](https://www.toptal.com/designers/ui/dark-mode-ui-design-tips) | Practitioner article | A dark interface is "low-light", not "black", and fewer prominent colors work better | 2, 3 |
| Swipe | [LogRocket: Accessible swipe](https://blog.logrocket.com/ux-design/accessible-swipe-contextual-action-triggers) | Practitioner article | Button alternatives, 48 targets with an 8 gap, hints, feedback, undo | 6.8, 7.2 |
| Swipe shopping | [Digiday](https://digiday.com/brands/swipe-right-buy-e-commerce-apps-take-design-cues-tinder) | Industry report | A critic argues swipe discovery needs extra functionality | 7.1 |
| Shopping experience | [Baymard: Mobile App UX](https://baymard.com/research-articles/mobile-app-ux-trends) | UX research | Relevant alternatives reduce repeated navigation | 8.5 |
| RN performance | [Expo Blog: Tendbble](https://expo.dev/blog/shipping-a-performance-first-video-feed-how-tendbble-built-a-real-time-social-app-with-expo) | Team case study | Reanimated for 60fps, and a Blurhash thumbnail covers loading | 7.4, 8.1 |
| Swipe libraries | [react-native-swipeable-stack](https://github.com/Refacto-Studio/react-native-swipeable-stack) | Open-source library | Default threshold about 30% of the screen, velocity 800, and a limited number of cards | 7.3 |
| Card ratio | [Storyly: Swipe Card guide](https://docs.storyly.io/docs/canvas-design-guide-copy) | Product documentation | 4:5 or 1:1 ratios for cards built on product feeds | 8.1 |
| RTL | [Material: Bidirectionality](https://m2.material.io/go/design-bidirectionality) | Official guidance | Arrows mirror, and icons that contain text need care | 10.2 |
| RTL | [Apple WWDC22: Design for Arabic](https://developer.apple.com/videos/play/wwdc2022/10034/) | Official guidance | Layout, icons, the Arabic font, and numerals | 10 |
| RTL | [Spotify Engineering: RTL](https://engineering.atspotify.com/2019/4/right-to-left-the-mirror-world) | Company experience | They chose one numeral system (Western) and kept it | 10.3 |
| RTL | [UX Collective: Arabic users](https://uxdesign.cc/testing-and-designing-for-arabic-speaking-users-acbe701b9fed) | Practitioner article | Mirroring is a core rule, and mixing numeral systems is a common mistake | 10.2, 10.3 |
| RTL | [Translated: RTL mistakes](https://translated.com/resources/arabic-rtl-market-localization-mistakes) | Article | Mirroring is not a simple flip, and numerals and media stay LTR | 10.2 |
| RTL in RN | [DEV: Arabic app with Expo](https://dev.to/ahmedashourdev/what-i-learned-shipping-a-fully-rtl-arabic-app-with-react-native-and-expo-f14) | Developer experience | LTR-first styles with logical properties, and check RTL only where the engine does not mirror | 10.4 |

**What I did not verify:** the serendy.ai site itself (the colors come from the owner), and the site's fonts, shapes, and logo, and any original internal Serendy design. This document builds an MVP identity from the confirmed values only, and does not claim to match Serendy's original design.

---

## 15. Open Decisions

| # | Decision | Options | My recommendation |
|---|---|---|---|
| D1 | Dark background shade | `#000000` or `#0A0A0A` | Start with `#000000` (brand), and change it if smearing appears in device testing |
| D2 | Primary button in light mode | Black with Lime text, or Lime with a 1.5px black border | Black with Lime text (17.83:1 contrast, and matches the inversion rule) |
| D3 | Swipe semantics | A (vertical) or B (horizontal) | A for the MVP |
| D4 | Fonts | Inter + Noto Sans Arabic, the system font, or the website's fonts | Check the website first |
| D5 | Error color | `#FF5A5F` / `#B42318`, or do without | Adopt a single Danger color for text |
| D6 | Default theme | Follow the system, or always dark | Follow the system; design starts from dark, with a manual option in settings |
| D7 | Shapes | The radii in section 5, and a pill or rectangle for buttons | Match them to the website |
| D8 | Numeral system | Western or Arabic-Indic | Western for prices |
| D9 | Logo, app icon, and splash screen | Not available to me | Send the original files; my suggestion is a black ground with a Lime mark |
| D10 | Affiliate disclosure wording | — | Legal review per market |
| D11 | Language of the internal demo | LTR or RTL | Settling this decides RTL testing priority |

---

## 16. Pre-Handoff Checklist for Any Screen

- [ ] All colors come from tokens, with no raw HEX.
- [ ] Lime never appears as text, an icon, or a border on White or Slate.
- [ ] One Primary button per screen.
- [ ] Every text is ≥ 4.5:1 and every icon and field border is ≥ 3:1.
- [ ] States do not depend on color alone.
- [ ] Touch targets are ≥ 44/48 with an 8 gap.
- [ ] Every gesture has an alternative button.
- [ ] All states exist: Loading, Empty, Error, Image failed, Unavailable.
- [ ] Price and availability follow section 8.2.
- [ ] The screen holds up at 200% text size.
- [ ] Tested with Reduce Motion.
- [ ] Tested in RTL (or documented as deferred).
- [ ] Tested in both dark and light modes.
- [ ] Scrolling tested on a real OLED device (iPhone and Samsung).

---

## Revision Log

**Version 1.0 (December 17, 2026):** First release. Adopted the four owner-confirmed colors, derived the shades by documented rules and computed contrast with the WCAG formula, tied the design to the MB screens, added a research summary from practitioner communities and official guidance, and listed 11 open decisions. This English edition is a translation of the Arabic v1.0, with the light-mode `surface1` value corrected to `#F1F4F8` (it was `#F0F4F8` because of a rounding difference).

*End of document.*
