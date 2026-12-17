# Serendy — Agent Guide

This is **Serendy**, an Expo (SDK 58) / React Native (`0.88`) mobile-first product discovery app backed by Supabase (EU). Prioritize mobile-first patterns, 60fps feed performance, strict security, and cross-platform compatibility.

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
npx expo install --fix      # fix incompatible package versions
```

Run `npx expo lint` and `npx tsc --noEmit` before declaring any task done.

## Architecture & Project Structure

- **Routing:** Use **Expo Router** (`src/app/`). Every file in `src/app/` is a route/screen; `_layout.tsx` defines navigators. Keep all non-route code outside `src/app/`.
- **Source layout (`@/*` → `./src/*`):**
  - `src/app/` — screens and layouts only
  - `src/features/` — feature modules (`discover`, `product`, `saved`, `search`, `settings`)
  - `src/components/` — reusable UI components
  - `src/theme/` — design tokens (`tokens.ts`)
  - `src/lib/` — Supabase client, config, analytics, localization helpers
  - `src/types/` — shared TypeScript types aligned with backend `*_v1` contracts
- **Reference Docs (`Docs/`):** Treat these as the source of truth before implementing features (do not duplicate their contents here):
  - Product scope & UX: `Docs/Serendy_MVP_Product_Blueprint_AR_v1.3.md`
  - Backend contract, schema & RLS: `Docs/Serendy_Backend_Blueprint_AR.md`
  - Visual identity & tokens: `Docs/Serendy_Design_Identity_AR_v1_0.md`

## Product, Backend & Security Rules

- **Discovery first, purchase at partner:** No unified cart, no in-app checkout, no owned inventory. Outbound links open partner stores/apps cleanly.
- **Data honesty:** Never fabricate prices, stock, or specs. Keep `price_amount` (numeric) separate from `currency_code` and tied to `country_code`. Distinguish `unavailable` vs `unknown`, and only treat offers as live when verified within `freshness_ttl`.
- **Supabase client security:** Use **only** the Publishable key (`sb_publishable_...`) and the user's JWT session. NEVER include `service_role`, `sb_secret_...`, or legacy `eyJ...` keys in app code or `.env` bundled with the app.
- **Anonymous auth & RLS:** Anonymous users have role `authenticated`. Always refresh the session immediately after linking an anonymous user to a permanent identity (prevents `42501`), and include explicit `user_id` filters on private table queries.
- **Backend logic stays in Postgres/Edge:** Feed ranking, filtering, deduplication, and search live in `*_v1` RPCs (`get_feed_v1`, `get_product_v1`, `search_products_v1`, `ingest_events_v1`). LLM assistant returns structured JSON filters only; results come from Postgres.

## UI, Performance & Accessibility Rules

- **Theme tokens only:** Use `useTheme()` and constants from `src/theme/tokens.ts`. Never hardcode raw HEX values in components.
- **Dark-first + Lime discipline:** Default dark (`#000000`). Use Lime (`#C8FF3D`) for **one** primary CTA/active signal per screen. NEVER use Lime as text, icon, or border on White (`#FFFFFF`) or Light Slate (`#E2E8F0`).
- **Feed performance:** Use `expo-image` with reserved dimensions (`width`/`height`), prefetch upcoming cards, Reanimated for 60fps gestures, and keyset/cursor pagination.
- **Accessibility & RTL-ready:** Every swipe gesture must have a visible button alternative (`>= 48x48` dp / `44x44` pt touch target). Use logical layout properties (`marginStart`, `paddingEnd`, `start`, `end`) instead of `left`/`right`.

## Boundaries

- **Always:** Run `npx expo lint` and `npx tsc --noEmit` after code edits; handle Loading, Empty, Error, Image-failed, and Unavailable states.
- **Ask First:** Before installing new native libraries (breaks Expo Go and requires a dev build), modifying `app.json` native permissions/plugins, or changing backend `*_v1` contract shapes.
- **Never:** Create or edit `ios/` or `android/` manually (CNG via `app.json` + config plugins only); commit secrets/tokens; alter `Docs/` files unless explicitly requested.
