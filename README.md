# Serendy

A mobile-first **product discovery app** that helps users find products from multiple partner catalogs through a fast, visual feed, smart text & voice search, and an AI assistant — then sends them to the partner store to buy.

> Serendy is a **discovery-first** experience, not a marketplace. There is no cart, no in-app checkout, and no owned inventory. Every product links out to a partner store or app.

---

## ✨ Key Features

| Screen | What it does |
|---|---|
| **Discover** | A full-bleed swipeable product card feed (4:5 images, save/pass buttons, visit-store CTA). The core browsing experience. |
| **Product Detail** | Image gallery, variants (size/color), price & availability with verification time, similar items, and a sticky "Visit store" button. |
| **Search** | Text search with filter chips (category, merchant, price range, availability) and a results grid. |
| **Voice** | A bottom-sheet voice search with a live waveform, editable transcript, and tap-to-send. |
| **Assistant** | A conversational AI assistant that turns natural-language requests into structured product filters and returns results from the catalog. |
| **Saved** | A two-column grid of saved products, split into *Available* and *Unavailable* sections, with scroll-position recovery. |
| **Settings** | Theme (System / Dark / Light), language, currency, notifications, privacy, and account actions. |
| **Feedback** | An in-app feedback sheet for beta users. |

---

## 🛠 Tech Stack

- **Expo SDK 58** + **React Native 0.88** — cross-platform iOS / Android / Web from one codebase
- **Expo Router** — file-based navigation with a custom tab bar
- **MVVM architecture** — strict separation of Model, View, and ViewModel (see below)
- **Reanimated 4** + **Gesture Handler 3** — 60fps animations and swipe gestures on the UI thread
- **FlashList v2** — high-performance grids for Saved & Search
- **expo-image** — cached images with BlurHash placeholders
- **expo-haptics** — unified, purpose-built haptic feedback (never on every tap)
- **expo-audio** — voice recording and SFX
- **Supabase (EU)** — backend: Postgres, auth, RLS, storage, and `*_v1` RPCs *(currently running on a demo in-memory catalog; backend integration is planned)*

---

## 🏗 Architecture (MVVM)

The app follows a strict **MVVM (Model–View–ViewModel)** pattern to keep UI, business logic, and data separated.

```
src/
├── app/                    # Route adapters only (thin screens, zero business logic)
│   ├── _layout.tsx          # Root navigator + providers
│   └── (tabs)/              # Discover, Search, Saved, Assistant
├── features/               # Feature modules, each with model / view / viewmodel
│   ├── discover/            # Swipeable feed
│   ├── product/             # Product detail page
│   ├── search/              # Search + filters
│   ├── saved/               # Saved items grid
│   ├── assistant/           # AI chat
│   ├── voice/               # Voice search sheet
│   ├── settings/            # App settings
│   ├── feedback/            # Feedback sheet
│   └── catalog/             # Shared catalog data (currently demo)
├── components/             # Shared, theme-only presentational components
├── theme/                  # tokens.ts, motion.ts, ThemeProvider.tsx (single source of truth)
├── lib/                    # Supabase client, keyboard, layout, analytics, localization
└── types/                  # Shared TypeScript contracts
```

**Rules enforced by this structure:**
- `src/app/` — only navigation setup; no Supabase calls, no inline state machines.
- `features/<feature>/viewmodel/` — hooks that own UI state and intents; **no JSX or stylesheets**.
- `features/<feature>/view/` — pure presentational screens that consume ViewModel props and `@/theme` tokens only.
- `features/<feature>/model/` — DTOs, domain types, repositories.
- Colors, spacing, motion durations, and haptics come **only** from `@/theme`.

---

## 🎨 Design Principles

- **Dark-first** — default black background (`#000000`); surfaces separated by tonal layers, not shadows.
- **Lime as a signal** — Lime (`#C8FF3D`) is used for exactly **one** primary action or active state per screen. Never as text/icon/border on white or light gray.
- **Motion with purpose** — animations run on the UI thread via Reanimated, honor the system **Reduce Motion** setting, and never use hardcoded durations (use `@/theme` motion tokens).
- **Honest data** — prices and availability are shown as "live" only when verified within a freshness window; otherwise they're muted or labeled "may vary".
- **Accessibility-first** — every swipe gesture has a visible button alternative (≥44pt / 48dp touch targets), states are never conveyed by color alone, and the layout uses logical properties (`start`/`end`) for RTL readiness.

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 18+** (recommended 20 LTS)
- **npm** (bundled with Node)
- For iOS builds: **Xcode** + iOS Simulator (macOS only)
- For Android builds: **Android Studio** + an emulator

### 1. Install dependencies

```bash
npm install
```

### 2. Run the dev server

```bash
npx expo start
```

### 3. Open the app

From the Expo dev server:

| Press | Target |
|---|---|
| `i` | iOS Simulator |
| `a` | Android Emulator |
| `w` | Web browser |
| `s` | Switch to Expo Go (see note below) |

On a **physical device**: install [Expo Go](https://expo.dev/go) and scan the QR code shown in the terminal.

> ⚠️ **Development Build required (recommended):** This app uses native modules (`expo-audio`, `react-native-worklets`, `react-native-gesture-handler`, etc.) that **do not run inside Expo Go**. For the full experience (voice, audio, gestures), build a native dev client:
>
> ```bash
> npx expo run:ios        # iOS
> npx expo run:android    # Android
> ```
>
> Expo Go will still launch the app, but voice/audio features will not work.

### 4. Environment variables

**Currently not required.** The app runs on an in-memory demo catalog — no `.env` file or API keys are needed to develop the UI. Supabase backend integration is planned.

### Troubleshooting

```bash
npx expo install --fix   # Align dependency versions with Expo SDK 58
npx expo-doctor          # Diagnose dependency & config issues
```

---

## ✅ Quality Checks

Run these before declaring any task complete:

```bash
npx expo lint          # Lint (eslint-config-expo)
npx tsc --noEmit       # Type-check (strict mode)
npx expo-doctor        # Diagnose dependency & config issues
```

---

## 📚 Documentation

| Document | What it covers |
|---|---|
| [AGENTS.md](./AGENTS.md) | Agent coding rules, architecture, and conventions |
| [Product & MVP Blueprint](./Docs/Serendy_MVP_Product_Blueprint_EN_v1.3.md) | Product definition, features, user journey, MVP scope |
| [Backend Blueprint](./Docs/Serendy_Backend_Blueprint_EN.md) | Supabase schema, RLS, `*_v1` RPCs, ingestion, assistant |
| [Design Identity & Tokens](./Docs/Serendy_Design_Identity_EN_v1_0.md) | Color system, typography, components, motion, accessibility |
| [Working plans](./Docs/) | UX audit, theme review, Discover animation, product detail, search, motion & audio |

---

## 🗺 Current Status

- **Frontend:** Full MVVM app with all screens, custom tab bar, theming, animations, haptics, and a demo catalog (6 products).
- **Backend:** Not yet wired. The app runs on an in-memory demo catalog; Supabase RPCs (`get_feed_v1`, `search_products_v1`, etc.) are planned.
- **Next:** Backend integration, real catalog ingestion, and the "load more" pagination that is already scaffolded in Search & Saved.
