# Serendy — Agent Guide

This is **Serendy**, an Expo (SDK 58) / React Native (`0.88`) mobile-first product discovery app backed by Supabase (EU), structured using **MVVM (Model – View – ViewModel)**. Prioritize mobile-first patterns, 60fps feed performance, strict security, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json` (currently `58`).
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v58.0.0/` (or `v<major>.0.0/`).
3. For anything else, fetch `https://docs.expo.dev/llms.txt` (index of all Expo docs + corrections to LLM misconceptions) or append `.md` to any `docs.expo.dev` URL. To search docs locally: `npx @expo/agent-cli docs:sync`.

## Commands

```bash
npx expo install <package>   # ALWAYS use instead of npm install for Expo/RN packages
npx expo start               # start the dev server
npx expo lint                # lint
npx tsc --noEmit            # typecheck (strict mode)
npx expo-doctor              # diagnose dependency and config issues
npx expo config --type introspect # inspect resolved native config & theme plugins
npx expo install --fix      # fix incompatible package versions
```

Run `npx expo lint` and `npx tsc --noEmit` before declaring any task done.

## Architecture & MVVM Flow (`@/*` → `./src/*`)

Follow strict **MVVM** separation with **Expo Router** (`src/app/`):

- **`src/app/` (Route Adapters only):** Thin Expo Router screens (`useLocalSearchParams`, navigator layouts in `_layout.tsx`). Zero business logic, zero direct Supabase calls, zero inline state machines.
  - Root Stack (`src/app/_layout.tsx`): wraps `(tabs)`, `product/[id]`, `settings`, `voice` (`formSheet`), `feedback` (`formSheet`), and `+not-found`. Keep detail and modal/sheet routes outside `(tabs)` so Back always returns to the source tab.
  - Custom Tabs (`src/app/(tabs)/_layout.tsx`): uses `expo-router/ui` (`Tabs`, `TabSlot`, `TabList asChild`, `TabTrigger asChild`) with `SerendyTabBar` & `SerendyTabButton` (`expo-symbols` `SymbolView` + `DI 6.4` active pill + keyboard auto-hide).
- **`src/features/<feature>/` (MVVM Feature Modules — `catalog`, `discover`, `product`, `saved`, `search`, `assistant`, `settings`, `voice`, `feedback`):**
  - `model/` — DTOs, domain types, mappers (e.g. `freshness_ttl` checks), and repositories calling Supabase `*_v1` RPCs.
  - `viewmodel/` — Custom hooks (`use<Feature>ViewModel.ts`) managing UI state unions (`loading | ready | empty | error | unavailable`), optimistic updates, cursor pagination, and command callbacks. **No JSX or StyleSheet here.**
  - `view/` — Pure presentational screens/components (`*View.tsx`) receiving ViewModel state + actions via props and consuming `@/theme` tokens only.
- **`src/components/`:** Shared atomic presentational components (`useTheme()` only).
- **`src/theme/`:** `tokens.ts` (palette, spacing, radii, touch targets, typography, `scrim`, `imageChrome`, `toNavigationTheme`) + `motion.ts` (`duration`, `easing`, `spring`, `motion`, `gesture` tokens + `haptic` + `useMotion`) + `ThemeProvider.tsx` (`AppThemeProvider`, `useTheme`, `useThemeController`) synced with React Navigation & `expo-system-ui`. Motion values and haptics come from here — never re-declare them in screens.
- **`src/lib/`:** Supabase client, `app_config`, `keyboard.tsx` (`AppKeyboardProvider` & `react-native-keyboard-controller` wrappers), layout (`useIsWideWeb`), analytics batching, and localization (`Intl.NumberFormat`).
- **`src/types/`:** Shared TypeScript contracts aligned with backend `*_v1` payloads.
- **Reference Docs (`Docs/`):** Source of truth before building features (do not duplicate their contents here):
  - Product scope & UX: `Docs/Serendy_MVP_Product_Blueprint_EN_v1.3.md`
  - Backend contract, schema & RLS: `Docs/Serendy_Backend_Blueprint_EN.md`
  - Visual identity & tokens: `Docs/Serendy_Design_Identity_EN_v1_0.md`

## Product, Backend & Security Rules

- **Discovery first, purchase at partner:** No unified cart, no in-app checkout, no owned inventory. Outbound links open partner stores/apps cleanly.
- **Data honesty:** Never fabricate prices, stock, or specs. Keep `price_amount` (numeric) separate from `currency_code` and tied to `country_code`. Distinguish `unavailable` vs `unknown`, and only treat offers as live when verified within `freshness_ttl`.
- **Supabase client security:** Use **only** the Publishable key (`sb_publishable_...`) and the user's JWT session. NEVER include `service_role`, `sb_secret_...`, or legacy `eyJ...` keys in app code or `.env` bundled with the app.
- **Anonymous auth & RLS:** Anonymous users have role `authenticated`. Always refresh the session immediately after linking an anonymous user to a permanent identity (prevents `42501`), and include explicit `user_id` filters on private table queries.
- **Backend logic stays in Postgres/Edge:** Feed ranking, filtering, deduplication, and search live in `*_v1` RPCs (`get_feed_v1`, `get_product_v1`, `search_products_v1`, `ingest_events_v1`). LLM assistant returns structured JSON filters only; results come from Postgres.

## UI, Colors, Performance & Accessibility Rules

- **Theme tokens only:** Import `useTheme()` / `useThemeController()` from `@/theme`. Never call raw `useColorScheme()` in UI components or hardcode raw HEX values outside `src/theme/tokens.ts`. `AppThemeProvider` is dark-first and persists the user's System/Dark/Light choice (`AsyncStorage`); change it only via `useThemeController().setMode`.
- **Motion & haptics (DI 7.4–7.6):** Animate `transform`/`opacity` only, on the UI thread via Reanimated, using `@/theme` motion tokens (`duration`, `easing`, `spring`, `motion`, `gesture`) — no hardcoded durations or curves. Respect Reduce Motion: fade only, ≤ 150 ms, no parallax/shimmer/visual shake (use `useReducedMotion` or `useMotion()`), and leave Reanimated's `ReduceMotion.System` default in place. Fire haptics only through `haptic` from `@/theme` (Save/Unsave, Chip select, Voice start/stop, errors) — never on every tap or swipe, and never as the sole carrier of information (DI 7.6).
- **Dark-first + Lime discipline:** Default dark (`#000000`). Use Lime (`#C8FF3D`) for **one** primary CTA/active signal per screen. NEVER use Lime as text, icon, or border on White (`#FFFFFF`) or Light Slate (`#E2E8F0`); in light mode, active fills invert to Black (`#000000`) with Lime (`#C8FF3D`) content.
- **App Icons & Splash:** Expo requires square `.png` assets (`1024x1024` for `icon.png`); keep splash dark (`#000000`) so the `#C8FF3D` emblem never sits on white.
- **Keyboard handling:** Keep `android.softwareKeyboardLayoutMode: "resize"` in `app.json` (Android edge-to-edge). Wrap root in `AppKeyboardProvider` and use `@/lib/keyboard` (`KeyboardAwareScrollView`, `KeyboardAvoidingView`, `KeyboardChatScrollView`, `KeyboardToolbar`, `useKeyboardHandler`); hide bottom tab bar (`SerendyTabBar`) when keyboard opens.
- **View purity & assets:** Views import static assets via `@/assets/*` and render only from ViewModel props/state; handle route errors via `ErrorBoundary` and `+not-found.tsx`.
- **Feed performance:** Use `expo-image` with reserved dimensions (`width`/`height`), prefetch upcoming cards, Reanimated for 60fps gestures, and keyset/cursor pagination.
- **Accessibility & RTL-ready:** Never use color alone to convey state (pair with icon/label). Every swipe gesture must have a visible button alternative (`>= 48x48` dp / `44x44` pt touch target, `>= 8` gap). Use logical layout properties (`marginStart`, `paddingEnd`, `start`, `end`) instead of `left`/`right`.

## Boundaries

- **Always:** Run `npx expo lint` and `npx tsc --noEmit` after code edits; handle Loading, Empty, Error, Image-failed, and Unavailable states.
- **Ask First:** Before installing new native libraries (breaks Expo Go and requires a dev build), modifying `app.json` native permissions/plugins, or changing backend `*_v1` contract shapes.
- **Never:** Create or edit `ios/` or `android/` manually (CNG via `app.json` + config plugins only); commit secrets/tokens; alter `Docs/` files unless explicitly requested.
