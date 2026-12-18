# SERENDY — Backend Blueprint (Supabase / Postgres)

## A reference document for building the backend and integrating it with the Mobile app in the MVP version

**Version:** 1.2 (v1.1: pre-implementation review — Appendix C; v1.2: fetch-layer decision and P0 gap filling — Appendix D)
**Prepared on:** 17 December 2026
**Companion document:** `Serendy_MVP_Product_Blueprint_EN_v1.3.md` (referred to here as **MB** = Mobile Blueprint)
**Attached files (executed and tested locally):** `supabase/migrations/20261217120000_core_schema.sql` and `20261218090000_p0_product_actions.sql`, and `supabase/tests/database/01_security_and_isolation`, `02_feed_and_events`, and `03_product_actions` (`.test.sql`).
**Purpose:** Define the backend architecture, the integration contract with the app, the data model, security, and the implementation plan, based on officially published best practices for Supabase and Postgres.

> **Accuracy notice:** The source of the requirements is the Backend job posting published on Wellfound (see MB section 2.2), which is not an internal specification. Everything related to **how to build** is taken from the official Supabase documentation and the engineering sources listed in section 13, dated 17 December 2026. Supabase documentation changes rapidly (API keys and Edge Functions limits are two examples), so verify against the official page before adopting any number or behavior.

---

## Table of Contents

1. Executive summary and architectural decisions
2. Review of shared principles (from MB to the backend)
3. Research summary: best practices and why they matter for Serendy
4. Proposed architecture
5. Data model and security (Schema and RLS)
6. Mobile–Backend integration contract (API Contract)
7. Backend modules in detail
8. Monitoring, operations, and backups
9. Environments, migrations, and CI
10. Security review before Beta (January–February 2027)
11. Implementation plan linked to MB stages
12. Traceability matrix: Backend posting ← this document ← MB
13. Sources, verification status, and what remains unverified
14. Open questions for the founder
15. Appendix C: what changed in v1.1 and test evidence
16. Appendix D: what changed in v1.2 (fetch layer, P0, MVVM)

---

## 1. Executive summary and architectural decisions

### 1.1 The idea in one sentence

**Supabase (Postgres + Auth + Storage + Edge Functions) is the entire backend. The app talks to it through a Publishable key and the user session, and every business rule (availability, marketplace, ranking, permissions) lives in the database or in Edge Functions, not in the app.**

### 1.2 Architectural decisions (concise ADR)

| # | Decision | Rejected alternative | Reason | Source |
|---|---|---|---|---|
| A1 | RLS enabled on every exposed table + revoke default grants then grant only what is needed | Relying on policies alone | Policies do not revoke default Grants; a table without RLS is readable and writable by any role | S1 |
| A2 | The app carries the **Publishable key** only, and the Secret key never leaves Edge Functions/workers | Embedding `service_role` | `service_role` bypasses RLS entirely | S4 |
| A3 | **Anonymous** session (Anonymous Sign-in) by default with a later upgrade to an account | Mandatory account before browsing | Reduces friction and preserves RLS because the anonymous user uses the `authenticated` role | S6 |
| A4 | Ranking, filtering, and diversification in **RPC functions/Views** inside Postgres | Computing them in the app | Single testable logic, less data on the device (principle from MB 6.3) | MB |
| A5 | Catalog import via **queues (pgmq) + Cron + small workers** | Importing every partner in a single request | Edge Function CPU is limited to 2 seconds and waiting to 150 seconds | S8, S10 |
| A6 | The smart assistant returns **structured JSON filters only**, and results are read from the database with the user session | Letting the model write the answer and prices | Prevents inventing price/availability (MB 5.6 principle) and keeps RLS in force | MB |
| A7 | Image search with **pgvector + HNSW index** inside Postgres | A separate vector database | Data in one place and ready to JOIN with filters | S12 |
| A8 | Web subscriptions via signed Stripe Webhooks processed with **Idempotency** | Trusting a state sent by the app | The app is not trusted for payment state | S17 |
| A9 | **Separate** Supabase projects for development, Staging, and production, with changes via Migrations only | Editing production from the dashboard | Repeatability and reviewability | S16 |
| A10 | Workers and Edge Functions access `private` tables via a direct Postgres connection (`SUPABASE_DB_URL`) not through the Data API | Exposing `private` or granting `service_role` on it | Bypassing RLS does not bypass Grants (tested: `permission denied for schema private`), and supabase-js goes through the Data API so it cannot reach unexposed Schemas (inference) | S31 + test |
| A11 | Mandatory Grants template for every table/View/function in the same Migration, plus a guard at the end of the Migration that fails it if any table remains without RLS | Relying on default permissions | The default changed (30 May / 30 October 2026), and EXECUTE is granted to PUBLIC by default on functions | S29 + test |
| A12 | Feed ranking = `md5(feed_session_id \|\| product_id)` and eligibility (availability/freshness/market) is a **filter**; weights later as stable buckets | keyset on `score` which changes during the session | Prevents a product from being repeated or lost between pages | pgTAP test |
| A13 | The app fetches and writes via **direct RPC** (PostgREST with the user session). Edge Functions only for what needs secrets, an external service, or heavy processing, and are not a middleman for the feed | An Edge Function middleman (BFF) for everything | Reduces hops, Cold start, and CPU limits, and keeps RLS in force without duplicating authentication | S38 + measurement |

### 1.3 What this reference does not cover

It does not decide the choice of LLM provider, speech-to-text provider, Embeddings model, or Affiliate networks. These are commercial and technical decisions that are finalized with the founder (section 14). The document sets the **constraints and controls** that any choice must comply with.

---

## 2. Review of shared principles (from MB to the backend)

I reviewed the principles that MB was built on and extracted what they require of the backend. Each principle maps to an inspectable implementation rule:

| # | Principle in MB | Corresponding rule in the backend | Where it applies |
|---|---|---|---|
| P1 | **Three-confidence grading** (stated / inferred / suggested) | Every item here is tagged with its source: `[Sx]` from research, `[MB]` from the first document, `[general]` general engineering knowledge not verified in this session, `[suggestion]` | All sections |
| P2 | **Discovery first, purchase at the partner** | No cart, no Checkout, and no owned inventory in the backend. Tables serve discovery and referral only | Section 5 |
| P3 | **Do not invent data** (price/availability/specs) | The assistant only sees fields returned by the query, and availability is computed from `availability_status` + `last_checked_at`, not from the model | 7.5 |
| P4 | **unavailable ≠ unknown** and not showing stale information as if it were Live | A three-state `enum` + a validity period per partner; an unverified product does not enter the feed | 5.2 and 7.2 |
| P5 | **Price is a value + separate currency**, and the offer is tied to a market | `numeric` + `currency_code` + `country_code` in `product_offers` | 5.2 |
| P6 | **Business logic in the database**, not in the app | RPC/Views for Feed and Search; the app only displays | 6 and 7.3 |
| P7 | **Do not claim machine learning if it is fixed rules** | v0 ranking is transparent documented rules; do not call it "AI ranking" before a model exists | 7.3 |
| P8 | **No random target numbers before a Baseline** | Section 8 defines **metrics**, not goals; and the time values in the examples are temporary markers to be adjusted after measurement | 8 |
| P9 | **Start small then scale** (no hundreds of stores before proving daily retention) | A general ingestion layer with an Adapter per partner, and MVP with one or two sources only | 7.2 |
| P10 | **Privacy by design** (minors, disclosure, account deletion) | Account deletion as a backend function, an event retention policy, no user identifiers in partner links | 7.1 and 7.9 |

**Principle gaps I found in MB during the review (fixed in MB 1.3):**

1. MB 5.14 suggests anonymous sessions without mentioning that they use the `authenticated` role and pass through "registered users only" policies, nor the need for CAPTCHA and periodic cleanup. Added in MB 1.3 [S6, S7].
2. MB says "do not put secrets in the app" without distinguishing between Publishable and Secret. Added in MB section 11 [S4].
3. MB 5.14 defers the digital age of consent to "legal review". France and Belgium were verified (section 3.12), and Switzerland remains unverified.

---

## 3. Research summary: best practices and why they matter for Serendy

> The formulations below are rephrased in our own words. Full links are in section 13.

### 3.1 RLS and Grants

- A table in a Schema exposed to the API **without RLS** is read and written by any role that has a Grant on it. For projects that still grant `anon` and `authenticated` default permissions, they must be explicitly revoked; adding policies does not revoke them [S1].
- Work order for each table: enable RLS ← revoke grants ← grant only what is needed ← write a policy for each operation ← write pgTAP tests confirming allow/deny for the `anon` and `authenticated` roles ← run `supabase test db` [S1].
- In an UPDATE, `using` determines which rows are modified, and `with check` determines the shape of the resulting row, with which the user is prevented from reassigning `user_id` to someone else [S1].
- Views bypass RLS by default because they are created with their owner's permissions; in Postgres 15+ use `security_invoker = true` [S1, S20]. Materialized Views do not support RLS at all so they must not be exposed [S20].
- Grants and RLS are written in the **same Migration** [S1].

**Meaning for Serendy:** Every table in section 5 comes with Grants, policies, and a test. And any View on user tables (such as saved items) is `security_invoker`.

### 3.2 API exposure (Data API)

- Every table, View, or function in an exposed Schema can be accessed with the public key. New functions are callable by all roles by default [S3].
- **A breaking change now in force:** The "Automatically expose new tables and functions" setting is off by default for new projects as of 30 May 2026, and mandatory on existing projects as of 30 October 2026 [S29]. Any new table, View, or function **is not exposed and is not granted permissions** unless you explicitly grant them. Tables that existed before the change were not affected. **[Docs]**
- Functions: Postgres grants EXECUTE to PUBLIC by default, and revoking it at the Schema level alone is not enough [S29]. So every function needs, in the same Migration: `revoke all on function ... from public, anon;` then `grant execute ... to authenticated;`. And every View needs an explicit `grant select` (tested: without it `permission denied for view`). **[Tested]**
- `SECURITY DEFINER` functions bypass RLS because they run with their creator's permissions, so they must not be used to solve a permissions error, and are placed in a **non-exposed** Schema, contain an `auth.uid()` check, and set `search_path` [S20].
- A dedicated Schema such as `api` may be used to define the API surface clearly, provided every table in it is treated the same as `public` [S3].

**Meaning:** We propose keeping `public` for intentionally exposed tables, Views, and RPCs, and `private` (non-exposed) for security functions, Staging, and internal work tables.

### 3.3 API keys

- **Publishable key** (`sb_publishable_...`) is safe for the app and browser and relies on RLS. **Secret key** (`sb_secret_...`) is for servers, Edge Functions, and workers and bypasses RLS (`BYPASSRLS`) [S4].
- The old `anon` and `service_role` keys are being deprecated. Official sources say "end of 2026" on one page and "early 2027" on another, so the exact date is uncertain and must be verified before Beta [S4, S5].
- `pg_net` calls (including Database Webhooks) that used to send `service_role` in the `Authorization` header must send the new key in the `apikey` header because it is not a JWT [S5].
- Inside Edge Functions, the `SUPABASE_PUBLISHABLE_KEYS` and `SUPABASE_SECRET_KEYS` variables are available as JSON dictionaries [S5, S9].
- Functions called from Cron/pg_net/Webhooks with a Secret key (import, Embeddings, and notifications workers) need `verify_jwt = false` in `config.toml` together with key verification inside the function (`auth: 'secret'` in `@supabase/server`), otherwise they return 401 [S30]. The highest level of assurance here is verification inside the function itself, not leaving `verify_jwt` alone. **[Docs]**

**Meaning:** We build on the new keys from day one, because Beta is in March 2027, which is close to the deprecation window.

### 3.4 Identity: anonymous sessions

- The anonymous user **is not** the `anon` role; it is a real user in `auth.users` that uses the `authenticated` role, and can be distinguished from a registered user via the `is_anonymous` Claim in the JWT [S6].
- Therefore any policy written for "registered users" **is passed by anonymous users**. The docs recommend a **Restrictive** policy that checks `is_anonymous` so that no other Permissive policy overrides it (because Permissive policies are combined with OR) [S7].
- Abuse risks: anonymous users are stored in the database, so it can be inflated by repeated requests. CAPTCHA (or Turnstile) is recommended, and the default limit of 30 requests per hour per IP is adjustable [S6]. Supabase does not automatically delete old anonymous users, so a periodic cleanup task is needed [S6].
- After linking the session to a permanent identity, the session must be refreshed (Refresh), otherwise requests fail with error `42501` until the Claims are renewed [S7].

- A Restrictive policy alone grants nothing; it needs a Permissive policy next to it [S33]. In `is_permanent_user()` we read `is_anonymous` from `auth.users` via `security definer` instead of relying on a Claim that may be stale after the upgrade, and we treat an unknown user as anonymous (fail closed) [S33]. **[Docs + tested]**
- **CAPTCHA on mobile is not just a setting:** It requires Turnstile via WebView or app attestation (Play Integrity/App Attest; the Expo library for that was alpha in September 2025 and its status has not been reviewed today) [S37]. Enforcing mandatory CAPTCHA breaks older app versions, so a version carrying the token must be released first [S37]. **[Community — open decision]**
- The Trigger that creates `profiles` on `auth.users`, if it fails, fails the anonymous sign-in itself, so keep it simple (insert with `on conflict do nothing`). **[Analysis]**
- Permissions are built on `app_metadata` not `user_metadata` (the latter is editable by the user), and deleting a user **does not invalidate** current Access tokens, so sessions are revoked before deletion in `delete-account`. **[Official Supabase skill]**

**Meaning:** MB 5.14 suggests this pattern; here we add the four controls: CAPTCHA, Restrictive policies, periodic cleanup, and session refresh after upgrade.

### 3.5 RLS performance

- Wrap functions in `select`: `(select auth.uid()) = user_id` instead of `auth.uid() = user_id` so it is evaluated once per query, not per row [S2].
- Add an index on columns used in policies (non-primary keys) [S2].
- Add an explicit filter (`.eq('user_id', ...)`) from the client so the query does not rely on RLS for filtering [S2].
- In join policies, compare against a fixed set (`team_id in (select ... where user_id = auth.uid())`) rather than joining to the source table [S2].
- Before rewriting a policy, measure the query with and without RLS (in a non-production environment) to know whether the policy is the cause [S2].

### 3.6 Edge Functions limits and what they mean for the architecture

Per the official limits page [S8]: memory 256MB; **max CPU time 2 seconds** per request (excludes network wait); response wait timeout 150 seconds (otherwise 504); wall-clock duration 150 seconds on the free plan and 400 on paid; up to 100 secrets per project with a 48KiB limit per secret; no outbound connections on ports 25 and 587.

**Meaning:**

- Parsing huge Feed files (CPU) inside a single Edge Function is not viable. We split the work into small batches through queues (section 7.2).
- Calling an LLM or a voice service is fine (network wait, not CPU), but a timeout and a max retry count must be set.
- Email is not sent via SMTP directly from an Edge Function (the ports are blocked); we use a mail provider API.
- The official pattern for securing functions now is `withSupabase` from `@supabase/server` (the `user`, `secret`, and `none` modes) instead of building `createClient` manually [S30]. And to access `private` tables from functions: a direct Postgres connection via `SUPABASE_DB_URL` [S31].

### 3.7 Queues and scheduling

- Supabase Queues are built on `pgmq`: messages stored in your database with **delivery guarantee**, consumer access controlled by permissions and RLS, and managed from the dashboard [S10].
- The common pattern: `pg_cron` schedules ← `pg_net` calls an Edge Function ← the function reads a batch from the queue and processes it. Scheduled work should preferably "add messages" to the queue rather than do the work itself [S10, two community articles: S21].
- Queue and schedule definitions are placed in Migration so that environments match [S21].
- **Reliability:** pgmq delivers at-least-once with a Visibility Timeout, so the worker is Idempotent. Required: a cap on the number of retries and a Dead-Letter channel for bad messages, and set the Visibility Timeout to p99 of batch processing [S34]. A Cron job shows "successful" when the request is sent even if the function fails, so the request result is monitored in `net._http_response` [S34]. Queues are not exposed to the Data API by default, so "Expose Queues via PostgREST" must not be enabled. **[Docs + community]**
- Supabase itself offers the "Automatic Embeddings" pattern: a Trigger adds a job to the queue, Cron batches it, and an Edge Function generates the vector and updates the column [S11].

### 3.8 pgvector and image search

- **HNSW** is the default recommended index, and it can be built immediately when the table is created (unlike IVFFlat which needs enough data) [S12].
- As of pgvector 0.8.0 there is an **iterative index scan** for filtered queries (`hnsw.iterative_scan`) which is **disabled by default**, and without it the query may return fewer results than requested when a selective `where` is present [S12]. This is important for us because every visual search will be filtered by market and availability.
- The dimension limit for the HNSW index is 2000 (and above that via `halfvec`) [S12, S22]. A CLIP model gives 512 or 768 dimensions depending on the version [S13, S23].
- Indexing is approximate; results may change slightly after adding the index [S12].

### 3.9 Product images and storage

- Supabase Storage offers a global CDN and on-the-fly image transformations (resize/crop/compress) with automatic WebP conversion for supporting clients; **available on the Pro plan and above** [S14].
- Image limit is 50MB and 110MP resolution for transformation [S14].
- The Smart CDN launch article says that updating or deleting an image purges the cache within about 60 seconds globally, and that pricing is based on the number of original transformed images, not the number of transformations [S24].

**Meaning:** The decision depends on **whether the terms of Affiliate networks allow copying product images to Storage**. If not, images stay on partner links and transformation does not apply (open question #3).

### 3.10 Stripe subscriptions

- The official Supabase example verifies the **Webhook signature** via `constructEventAsync` and the signing secret stored as a secret in Edge Functions; failure returns 400 [S17].
- The function that receives the external Webhook must be deployed without JWT verification (`verify_jwt = false` or `--no-verify-jwt`), because Stripe sends a signature, not a JWT; this makes the URL public, so the signature is the only line of defense [S17, and a community note S25].
- The body must be read as raw text before signature verification, and the event id recorded to prevent duplicate processing (Idempotency) [S26, community source].

### 3.11 Partner catalog import

Principles extracted from an engineering article on importing supplier files into Postgres [S18] (secondary source, verified by experiment):

- Upload the file directly to object storage then **parse in the background** (not in a single HTTP request).
- **Row-level validation** with an error report, so the whole file is not rejected because of one row.
- **Bulk Upsert that skips unchanged rows** (a `WHERE` clause on `ON CONFLICT DO UPDATE`) so `updated_at` reflects only changes and downstream tasks (such as indexing) run on changes only.
- A product absent from the file is marked **for hiding, not deletion**, and only after a full file passes validation with a reasonable row count, recording the last import that saw it.
- Handle **duplicate delivery** of the task by checking the import status first.

### 3.12 Minors (GDPR Article 8)

- GDPR sets 16 as the default and allows countries to lower it to 13; **there is no uniform age** across the Union, and a multi-market service must review each market [S19].
- **France:** 15 years; below that, the consent of both the minor and the holder of parental authority is required [S19-a].
- **Belgium:** 13 years (Article 7 of the law of 30 July 2018) [S19-b].
- **Switzerland:** not covered in this research. It is not a Union member and has its own law (nFADP), so equality with the European model must not be assumed.
- These figures apply when **consent** is the legal basis for processing; the legal basis for analytics and notifications needs to be defined with a specialist.

> **This is not legal advice.** It is used to design a decision point (age gate), not to adopt legal wording.

### 3.13 Production and operations

- Review the **Security Advisor** and **Performance Advisor** from the dashboard, enable RLS on all tables, protect the Supabase account with MFA, and have multiple owners in the organization [S15].
- `pg_stat_statements` to identify slow queries, and load testing (preferably in Staging) [S15].
- **PITR** is recommended if you expect a database larger than 4GB; project disks have 99.8–99.9% durability by default, PITR for durability, and Replicas for availability [S15].
- The free plan may be paused after 7 days of low inactivity; the Pro plan gives support, and Pro opens Branching [S15, S16].
- Set `statement_timeout` for the `authenticated` role to prevent runaway queries [S27, community source].

---

## 4. Proposed architecture

### 4.1 Components

```text
                    ┌──────────────────────────────────────┐
                    │        Mobile (React Native/Expo)    │
                    │     Publishable key + user JWT         │
                    └───────┬───────────────┬──────────────┘
                            │               │
              PostgREST (RPC / tables)      Edge Functions
              RLS with user identity         (assistant, stripe-checkout,
                            │               delete-account, stt-proxy)
                            ▼               │
        ┌───────────────────────────────────▼──────────────┐
        │                Postgres (EU region)              │
        │  public:   tables + Views(security_invoker) + RPC│
        │  private:  definer funcs, staging, stripe_events, │
        │            merchant_feed_runs, product_embeddings │
        │  extensions: pgmq, pg_cron, pg_net, pgvector, pg_trgm│
        └──────┬───────────────────────────┬───────────────┘
               │ Cron → Queue → workers     │
               ▼                           ▼
   ┌────────────────────────┐     ┌──────────────────────┐
   │ Ingestion workers       │     │ Supabase Storage      │
   │ (small Edge Functions   │     │ raw Feed files,       │
   │  or external heavy       │     │ images (if allowed)   │
   │  worker)                 │     │                       │
   └──────────┬─────────────┘     └──────────────────────┘
              │ Secret key (server only)
              ▼
   Affiliate networks / Partner APIs      LLM / STT / Embeddings provider (external)

   Stripe ──(signed Webhook)──► Edge Function ──► subscriptions
```

### 4.2 Responsibility of each component

| Component | Does | Does not do |
|---|---|---|
| **PostgREST + RPC** | Read the feed, search, and saved items with the user's identity | Does not use the Secret key |
| **Edge Functions (request–response)** | Assistant, creating a Stripe session, account deletion, voice proxy if needed | Does not parse large files (CPU limit) [S8] |
| **pg_cron + pgmq** | Schedule synchronization and distribute work in batches | Does not execute heavy work inside SQL |
| **Ingestion workers** | Fetch a partner file, validate, Upsert, add Embeddings jobs | Do not expose an interface |
| **Storage** | Raw Feed files, and product images if terms allow | Does not store user voice recordings |
| **Stripe Webhook function** | Verifies the signature and updates `subscriptions` | Does not trust state from the app |

### 4.3 Key flows

**a. Opening the app for the first time:** `signInAnonymously` (with CAPTCHA) ← create `profiles` via Trigger ← call `get_feed_v1` ← display cards.

**b. Saving:** `insert` into `saved_products` (RLS: record owner) ← update `user_seen_products` ← `product_saved` event.

**c. Going to the partner store:** The app opens `affiliate_url` from the offer ← records a `merchant_outbound_clicked` event with a random click identifier `click_id`, not the user id.

**d. Catalog update:** Cron adds a job for each due partner ← a worker fetches the file ← parses it in batches ← Upsert ← mark absentees for hiding ← Embeddings jobs (P3).

**e. Assistant:** App ← Edge Function `assistant-query` ← LLM returns JSON filters ← validate Schema ← call `search_products_v1` **with the user session** ← return database results and a short explanation built from their fields.

---

## 5. Data model and security (Schema and RLS)

> **This section is the detailed reference for the Schema, and in case of conflict with MB section 7, this section prevails.** The code below is a **draft** to be tested locally with `supabase db reset` and `supabase test db` before any adoption.

### 5.1 Conventions

- **Schemas:** `public` (intentionally exposed) and `private` (non-exposed; Definer functions, Staging, work tables). Verify that the Exposed schemas list in the Data API settings contains only what you intend [S3].
- Every table in `public`: `enable row level security` + `revoke all` from `anon, authenticated` + `grant` what is needed + a policy for each operation + a pgTAP test, in the **same Migration** [S1].
- Roles: grant `anon` nothing; the app performs an anonymous sign-in first, so all users reach it with the `authenticated` role. This way crawlers cannot read the catalog without a session.
- Identifiers are `uuid`; times are `timestamptz`; price is `numeric(12,2)` separate from currency (principle P5).
- **Wrapper pattern:** when a Definer function is needed (such as searching Embeddings stored in `private`), it is written in `private` and a `security invoker` wrapper is created in `public` that calls it. This requires granting `usage on schema private` and `execute` to the relevant role without exposing the Schema in the API. **[Tested locally: without EXECUTE or without USAGE the call fails]**
- **Functions used inside RLS policies** (such as `private.is_permanent_user()`): need `grant execute` to the role that reads the table, but **not** `usage` on `private`; this way the client cannot call them by name. Revoking EXECUTE from them breaks the policy (`permission denied for function`). **[Tested]**
- **Worker access to `private` tables:** via a direct Postgres connection (A10). Granting to `service_role` alone is not enough because supabase-js goes through the Data API which does not see `private`. And `private` tables have RLS enabled and no Grants to any API role.
- **Migration template for each new object:** table: `enable RLS` ← `revoke all ... from public, anon, authenticated` ← `grant` what is needed ← a policy for each operation. function/View: `revoke all ... from public, anon` ← `grant ... to authenticated`. And at the end of the file a guard fails the Migration if any table exists without RLS (see the attached file).
- **Index for every foreign key:** Postgres does not create it. A pgTAP test checks this automatically; and our local measurement: deleting 50 anonymous users with a million events took 3.5 seconds without an index on `user_events(user_id)` and 53 milliseconds with it.
- Every Definer function: `set search_path = ''` + an `auth.uid()` check + revoke `execute` from `public` and `anon` [S20].
- Views on user data: `with (security_invoker = true)`. No Materialized Views in an exposed Schema [S20].

### 5.2 Catalog

> **v1.1:** The reference DDL that was implemented and tested is `supabase/migrations/20261217120000_core_schema.sql`, and it takes precedence over the code shown in this section when they differ. Added in it: search column and index (`search_vector`), missing foreign-key indexes, View and function Grants, and tables 5.3/5.4 for stages 0–2.

```sql
create extension if not exists pg_trgm;
create extension if not exists unaccent;
create schema if not exists private;

create type public.availability_status as enum ('available', 'unavailable', 'unknown');

create table public.merchants (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  domain                text,
  logo_url              text,
  supported_countries   char(2)[] not null default '{}',
  supported_currencies  char(3)[] not null default '{}',
  feed_source           text,                       -- api | affiliate_feed | file
  feed_status           text not null default 'inactive'
                          check (feed_status in ('inactive','active','paused','failing')),
  freshness_ttl         interval not null default interval '24 hours',  -- temporary value, set after measurement (P8)
  is_enabled            boolean not null default false,
  created_at            timestamptz not null default now()
);

create table public.products (
  id                   uuid primary key default gen_random_uuid(),
  merchant_id          uuid not null references public.merchants(id),
  external_product_id  text not null,               -- partner identifier; do not use the title as the identifier
  title                text not null,
  description          text,
  brand                text,
  category             text,
  canonical_url        text,
  is_active            boolean not null default true,   -- hide, not delete
  content_hash         text not null,                   -- detects changes on import
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (merchant_id, external_product_id)
);

-- offer: price and availability are tied to a market and currency
create table public.product_offers (
  id                   uuid primary key default gen_random_uuid(),
  product_id           uuid not null references public.products(id) on delete cascade,
  country_code         char(2) not null,
  currency_code        char(3) not null,
  price_amount         numeric(12,2) not null check (price_amount >= 0),
  affiliate_url        text not null,
  availability_status  public.availability_status not null default 'unknown',
  last_checked_at      timestamptz,
  source_updated_at    timestamptz,
  unique (product_id, country_code)
);

create table public.product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  image_url   text not null,
  sort_order  int  not null default 0,
  width       int,
  height      int
);

-- sizes/colors: at the offer (market) level because stock differs between markets
create table public.product_variants (
  id                   uuid primary key default gen_random_uuid(),
  offer_id             uuid not null references public.product_offers(id) on delete cascade,
  variant_label        text,
  size                 text,
  color                text,
  availability_status  public.availability_status not null default 'unknown'
);
```

**Source of truth for availability (resolves the duplication noted in MB 1.2):** `product_variants` is linked to `product_offers`, not to `products`. Offer availability = availability of any Variant when they exist, otherwise it is stored directly on the offer. It is computed by the import within the same transaction.

**Indexes (a minimum, reviewed with Performance Advisor [S15]):**

```sql
create index on public.products (merchant_id) where is_active;
create index on public.product_offers (country_code, availability_status, last_checked_at desc);
create index on public.product_images (product_id, sort_order);
create index on public.product_variants (offer_id);
```

**Permissions:**

```sql
-- for each catalog table: read for authenticated (including anonymous), write for service only
alter table public.products enable row level security;
revoke all on table public.products from anon, authenticated;
grant select on table public.products to authenticated;
grant select, insert, update, delete on table public.products to service_role;
create policy products_read on public.products
  for select to authenticated using (is_active);
-- repeat the pattern for merchants (is_enabled), product_offers, product_images, product_variants
```

### 5.3 User

```sql
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  locale       text,
  country_code char(2),
  age_bracket  text,        -- decided in MB 5.14; may be removed if age is not required
  updated_at   timestamptz not null default now()
);

create table public.user_preferences (
  user_id               uuid primary key references auth.users(id) on delete cascade,
  preferred_categories  text[] not null default '{}',
  preferred_brands      text[] not null default '{}',
  min_price             numeric(12,2),
  max_price             numeric(12,2),
  currency_code         char(3),
  updated_at            timestamptz not null default now()
);

create table public.saved_products (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id  uuid not null references public.products(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.user_seen_products (       -- satisfies the "no repetition" criterion in MB 5.1
  user_id       uuid not null references auth.users(id) on delete cascade,
  product_id    uuid not null references public.products(id) on delete cascade,
  last_seen_at  timestamptz not null default now(),
  last_action   text not null default 'seen' check (last_action in ('seen','saved','passed')),
  primary key (user_id, product_id)
);

create table public.user_events (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  uuid,
  event_type  text not null,
  session_id  uuid,
  created_at  timestamptz not null default now(),
  metadata    jsonb not null default '{}'
);
```

**Policy pattern (example `saved_products`), wrapped in `select` for performance [S2]:**

```sql
alter table public.saved_products enable row level security;
revoke all on table public.saved_products from anon, authenticated;
grant select, insert, delete on table public.saved_products to authenticated;

create policy saved_select on public.saved_products
  for select to authenticated using ((select auth.uid()) = user_id);
create policy saved_insert on public.saved_products
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy saved_delete on public.saved_products
  for delete to authenticated using ((select auth.uid()) = user_id);
```

**Helper to distinguish anonymous from registered (ready for features that require an account):**

```sql
create or replace function private.is_permanent_user()
returns boolean language sql stable
set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') <> 'true'
$$;

-- example of a Restrictive policy that no other policy can override [S7]
-- create policy permanent_only on public.<table> as restrictive
--   for all to authenticated using ((select private.is_permanent_user()));
```

> **Warning:** The Claim in the JWT is only updated after refreshing the session following the upgrade; otherwise requests may see error `42501` [S7]. Therefore the app must call a session refresh right after linking the identity (instruction in section 6.4).

### 5.4 Remaining tables

| Table | Schema | Key columns | Notes |
|---|---|---|---|
| `notification_preferences` | public | `user_id`, `push_enabled`, `categories`, `quiet_hours`, `timezone`, `updated_at` | `quiet_hours` and `timezone` for sending at an appropriate time (MB 5.9) |
| `push_tokens` | public | `id`, `user_id`, `push_token`, `platform`, `last_seen_at` | unique on `(user_id, push_token)`; the token is deleted on permanent delivery failure |
| `feedback` | public | `id`, `user_id`, `category`, `message`, `screen`, `app_version`, `created_at` | insert only with the user's own id |
| `subscriptions` | public | `user_id`, `provider` (stripe/apple/google), `provider_subscription_id`, `status`, `current_period_end`, `updated_at` | read by its owner; **no writing from the client** |
| `customers` | private | `user_id`, `stripe_customer_id` | links Stripe to the user |
| `stripe_events` | private | `event_id` (PK), `type`, `received_at`, `processed_at` | Idempotency for the Webhook |
| `assistant_usage` | private | `user_id`, `day`, `calls`, `tokens` | daily quotas and cost control |
| `merchant_feed_runs` | private | `id`, `merchant_id`, `started_at`, `finished_at`, `status`, `items_seen`, `items_failed`, `error_summary` | satisfies MB 6.2 (logging sync errors) |
| `feed_staging` | private | `run_id`, `merchant_id`, `external_product_id`, `payload jsonb`, `row_error` | staging area before Upsert |
| `product_embeddings` | private | `product_id`, `image_id`, `embedding vector(N)`, `model_version` | P3; dimension `N` per the chosen image model |
| `app_config` | public | `key`, `value jsonb` | includes `min_supported_app_version` and feature-kill flags; app read-only |

### 5.5 Permissions matrix (RLS)

Columns: **A** = anonymous user (`authenticated` role), **P** = user with an account, **S** = service (Secret key). The `anon` role has no permissions.

| Table | A | P | S |
|---|---|---|---|
| `merchants`, `products`, `product_offers`, `product_images`, `product_variants` | read | read | full |
| `profiles`, `user_preferences` | read/write own row | same | full |
| `saved_products` | read/insert/delete own rows | same | full |
| `user_seen_products` | read/insert/update own rows | same | full |
| `user_events` | **nothing directly** (the only path: `ingest_events_v1`) | same | full |
| `feedback` | insert with own id (+ read own rows optionally) | same | full |
| `notification_preferences`, `push_tokens` | write own rows | same | full |
| `subscriptions` | read own row | read own row | full |
| `app_config` | read | read | full |
| `private` tables | nothing | nothing | full |

> **Note:** `user_events` intentionally has no Grants and no client policies; if direct INSERT were allowed, the app could bypass the whitelist and the batch size limit in `ingest_events_v1`. The function is `SECURITY DEFINER` with its controls (`auth.uid()` check, fixed `search_path`, no execution for anon, `user_id` from the session, not the input).

> **Always verify:** Every "nothing" or "same" cell must have a corresponding pgTAP test, with at least **two different users** to prove isolation (the interview question the Backend posting itself asked).

### 5.6 Retention and deletion

- `user_events`: a time-based retention policy (duration decided legally) via Cron, and monthly table partitioning is recommended if it grows large. **[General]**
- Old anonymous users: a periodic Cron task deletes inactive anonymous users from `auth.users`, and deletes cascade via `on delete cascade`. The published example deletes anonymous users older than 30 days; our duration is adjusted based on the retention target because deleting them wipes their saved items [S6].
- Account deletion: an Edge Function with the Secret key deletes the user from `auth.users` (so rows cascade), cancels the Stripe subscription, and deletes notification tokens; it is called from the app (Apple requirement, see MB 11).

---

## 6. Mobile–Backend integration contract (API Contract)

### 6.1 General rules

1. **Versions:** every public endpoint uses the `*_v1` format. Apps installed on users' devices stay alive for weeks after release, so changes are **additive only**, and any breaking change means a side-by-side `v2`. **[Suggestion]**
2. **Minimum version:** the `app_config` table holds `min_supported_app_version`; the app reads it at launch and shows an "Update the app" screen if needed, with a kill switch for each feature (assistant, voice, image search). **[Suggestion]**
3. **Prices:** returned as a numeric string with the currency (`"49.99"` + `"EUR"`) to avoid floating-point errors, and Locale-based formatting is done in the app (MB 5.12).
4. **Availability:** returns `available` only for items verified within the partner's validity period; otherwise it does not enter the feed, and is shown in the detail with status `unknown` along with `checked_at` (principle P4).
5. **Cursor:** opaque to the app; its internal shape can change without breaking the contract.
6. **Errors:** fixed string codes (`RATE_LIMITED`, `PRODUCT_UNAVAILABLE`, `MARKET_UNSUPPORTED`, `UPGRADE_REQUIRED`, `NOT_ALLOWED`) translated in the app; no user-facing text messages from the server.
7. **Keys:** the app uses only the Publishable key and the user session [S4].

### 6.2 Endpoints table (linked to MB sections)

| App feature (MB) | Backend endpoint | Type | Authentication | Core inputs | Core outputs | Priority |
|---|---|---|---|---|---|---|
| Opening the app / identity (5.14) | `auth.signInAnonymously` + CAPTCHA | Supabase Auth | — | CAPTCHA token | session | P0 |
| Initial setup | `get_app_config_v1` (or read `app_config`) | table | A/P | — | `min_supported_app_version`, feature flags | P0 |
| Discover Feed (5.1, 5.2) | `get_feed_v1` | RPC | A/P | `country`, `limit`, `cursor`, `feed_session_id` | `items[]`, `next_cursor`, `feed_session_id` | P0 |
| Product Detail (5.3) | `get_product_v1` | RPC | A/P | `product_id`, `country` | product + images + offer + Variants + `checked_at` | P0 |
| Save/unsave/pass (5.1, 5.8) | `set_product_action_v1` (**v1.2**) instead of two writes from the app | RPC | A/P | `product_id`, `action` ∈ seen/passed/saved/unsaved | `saved` | P0 |
| Saved list (5.8) | `list_saved_v1` | RPC/View | A/P | `country`, `cursor` | items with **current** availability status | P0 |
| Going to the partner (5.10) | `get_outbound_link_v1` (**v1.2**): the link is requested only on tap and is not sent in feed cards | RPC + event | A/P | `offer_id` | `url`, `click_id`, `availability` | P0 |
| Event logging (5.13, 10.1) | `ingest_events_v1` | RPC | A/P | array of events (max batch size) | accepted count | P0 |
| Text search (5.4) | `search_products_v1` | RPC | A/P | `q`, filters, `country`, `cursor` | same shape as feed card | P1 |
| Preferences (P1 in MB 8) | `user_preferences` | table | A/P | categories, brands, price | — | P1 |
| Feedback (5.13) | `feedback` | table | A/P | type, message, screen, version | — | P1 |
| Assistant (5.6) | `assistant-query` | Edge Function | A (lower quota)/P | `text`, `locale`, `country` | `filters`, `items[]`, `explanation` | P2 |
| Voice (5.5) | STT: on device or `stt-proxy` | open decision | A/P | audio | text (reviewed before sending) | P2 |
| Notifications (5.9) | `push_tokens` + `notification_preferences` | tables | A/P | token, categories, timezone | — | P2 |
| Image similarity (5.7) | `similar_products_v1` (from a product) / `image-search` (uploaded image) | RPC / Edge Function | A/P | `product_id` or image | ranked items | P3 |
| Web subscription (5.11) | `stripe-checkout` then read `subscriptions` | Edge Function + table | **P only** | plan | payment link | P3 |
| Account deletion (11) | `delete-account` | Edge Function | P (and A) | confirmation | — | **before Beta** |

### 6.3 Feed card shape (proposed)

```json
{
  "items": [
    {
      "product_id": "uuid",
      "offer_id": "uuid",
      "title": "…",
      "brand": "…",
      "image": { "url": "…", "width": 800, "height": 1000 },
      "price": { "amount": "49.99", "currency": "EUR" },
      "merchant": { "id": "uuid", "name": "…" },
      "availability": { "status": "available", "checked_at": "2026-12-17T08:00:00Z" },
      "saved": false
    }
  ],
  "next_cursor": "opaque",
  "feed_session_id": "uuid"
}
```

Dimensions (`width/height`) are sent with the image because MB 9.1 requires reserving space before loading to prevent layout shift.

### 6.4 Analytics events (shared reference with MB 10.1)

| Event | Mandatory fields | Note |
|---|---|---|
| `app_open` | `session_id`, `app_version` | |
| `onboarding_completed` | `session_id` | |
| `feed_impression` | `product_id`, `position`, `feed_session_id` | batched; not written row by row [MB 10.1] |
| `product_view` | `product_id` | |
| `product_saved` / `product_passed` | `product_id` | updates `user_seen_products` |
| `search_submitted` | `query_length`, `filters_count`, `results_count` | **raw search text is not stored** by default (privacy) **[suggestion]** |
| `voice_search_started` | `session_id` | no audio |
| `merchant_outbound_clicked` | `offer_id`, `click_id` | `click_id` is random, does not carry `user_id` |
| `notification_opened` | `notification_type` | |
| `feedback_submitted` | `category` | |
| `app_error` | `screen`, `error_code`, `app_version` | no personal data |
| `subscription_started`, `purchase_completed` | `plan` | P3 |

### 6.5 Implementation integration notes for the Mobile team

- After upgrading an anonymous user to an account: call **session refresh** immediately before any other request, otherwise `42501` errors appear [S7].
- Add an explicit `user_id` filter in private-table queries, and do not rely on RLS for filtering; this is faster [S2].
- Do not use any key starting with `eyJ` or `service_role` in any file shipped with the app [S4].
- When receiving `UPGRADE_REQUIRED` or a `min_supported_app_version` higher than your version, show the update screen and do not silently disable.

---

### 6.6 Fetch-layer decision: direct RPC vs Edge Function middleman

**Decision (A13):** every read and write of product and user data goes from the app **directly to RPC** via `supabase.rpc(...)` with the user session. Edge Functions are reserved for what cannot be done inside Postgres.

| Path | Fetch mechanism | Reason |
|---|---|---|
| Feed, detail, saved, search, actions, events, setup | **Direct RPC** | data logic runs near the data, RLS applies automatically, no extra hop |
| Assistant (LLM), STT, image upload for search, Stripe, account deletion, notifications, import workers | **Edge Function** | secrets, external providers, and heavy processing (6.2) |
| Aggregating data from partner sources | **Background workers** (section 7.2), not at request time | the app never sees the source |

**Why not an Edge middleman for the feed?** (1) Supabase's own documentation directs data-intensive operations to database functions and reserves Edge for cases that need low response latency or external services [S38]. (2) The middleman adds a network hop and Cold start, a 2-second CPU limit (3.6), and a large package that exceeds 2 seconds of startup [S39]. (3) To keep RLS in force the user's JWT must be passed manually, so we duplicate authentication for no benefit. (4) Any benefit of a middleman (Cache, rate limiting, WAF) can be added later in front of the API without changing the contract. **[Docs + community + local measurement of the function's own cost: 7.3]**

**Security of the direct path (applied to every RPC):**

1. `security invoker` + `set search_path = ''` + reject `auth.uid() is null` + `revoke` from `public, anon` + `grant` to `authenticated` (implemented).
2. Input sanitization inside the function: `limit` capped at 50, market `upper()`, cursor validated and rejected if malformed, action from a whitelist (implemented).
3. Field-limited DTO: no `affiliate_url` in the feed; requested via `get_outbound_link_v1` (implemented).
4. Fixed error codes (`PRODUCT_UNAVAILABLE`, `MARKET_UNSUPPORTED`, `INVALID_CURSOR`, `RATE_LIMITED`, `NOT_ALLOWED`), and the app translates them (implemented).
5. A cap of 500 saved items per user prevents table inflation from anonymous sessions (implemented).
6. **Not yet implemented:** per-user rate limiting on RPC (the feed is called without a limit), and protection against catalog extraction via request loops. The first is solved by CAPTCHA + Auth limits + a counter inside the functions; the second also means that direct SELECT on catalog tables allows bulk extraction, and the option of closing it (revoking SELECT from the tables and making access RPC-only via `security definer`) raises security complexity, so it is an **open decision**. **[Not tested]**

**Performance:** max 50 items per page, Keyset not OFFSET, and fetch `limit+1` to detect the end of the list without an empty request (implemented). For the app: page size 20, preload when 5 cards remain, and preload images (MB 9.1).

**Many sources and complexity outside the interface:** each partner has an Adapter in the workers that converts its format into the unified schema (`products`/`product_offers`/`product_images`/`product_variants`) before it reaches any table the app reads. The contract (DTO) contains no source-specific field, and does not return the source name or format. Adding a partner = rows in `merchants` + an Adapter + a test, **with no app release**. Availability, freshness, and market rules are computed in SQL only (a product that was verified too long ago = `unknown`), so the app never recomputes them.

### 6.7 MVVM readiness in the app (suggestion — app code not reviewed)

The app code has not been uploaded, so this is a proposed design, not an analysis of what is built. Layers:

```text
View (screens & components, no logic)
  └─► ViewModel (hook per screen: state + intents)      useFeedViewModel, useProductViewModel, useSavedViewModel
        └─► Repository (stable interface, no Supabase knowledge)  FeedRepository.getPage(cursor) ...
              └─► DataSource (the only one calling rpc)    feedApi.get_feed_v1(...) + Schema validation (zod) + Mapper → Domain
```

Rules:

1. No View or ViewModel imports the Supabase client; all calls are in the DataSource only.
2. DTO types are generated from the backend (`supabase gen types`) and validated at runtime with zod; any unexpected field is logged as `app_error` and does not break the screen. The Mapper converts the DTO into a `ProductCard` entity known only to the app.
3. `FeedViewModel` states match MB 5.1: `loading | ready | empty | error | end`, with `items`, `nextCursor`, and `feedSessionId`; and intents: `loadMore()`, `onSave()`, `onPass()`, `onOpenDetail()`, and `onOpenPartner()`.
4. Saving and passing are **optimistic** with a rollback if `set_product_action_v1` fails; and translating error codes to text is done in the ViewModel through a single map.
5. Events are batched in a local queue and sent as a batch (≤ 50) via `ingest_events_v1` every few seconds or when the app is closed; the user does not bear their failure.
6. `min_supported_app_version` and feature flags are read in `AppConfigViewModel` at launch before any screen.
7. **Contract testing:** for each `*_v1` there is a sample JSON file shared by the pgTAP test and the app unit test, so a contract break is detected before release.

### 6.8 Implementation status vs. requirements (as of v1.2)

Status: **I** = implemented and tested locally in Migration, **D** = designed only, **S** = a dashboard setting that has not been verified. **No Migration has been applied to a Supabase project yet** (the `Serendy` project in `eu-central-1` was empty when checked).

| Action/Requirement | Endpoint | Status |
|---|---|---|
| Opening the app and anonymous identity | Auth + `handle_new_user` Trigger | Trigger I; enabling Anonymous Sign-ins and CAPTCHA **S** |
| Setup and minimum version | `app_config` | I |
| Feed with availability and freshness | `get_feed_v1` | I (no diversification/weights) |
| Pass / save / unsave | `set_product_action_v1` | I |
| Product detail + variants + last checked | `get_product_v1` | I |
| Saved items with current availability | `list_saved_v1` | I |
| Open partner link + click | `get_outbound_link_v1` + `ingest_events_v1` | I |
| Events and analytics | `ingest_events_v1` | I (dashboard D) |
| Text search | `search_vector` + index | column and index I; `search_products_v1` D |
| Preferences, feedback, push tokens | tables and RLS | I |
| Sending notifications | Push worker | D |
| Importing hundreds of catalogs | `feed_staging`/`merchant_feed_runs` + queues + Adapters | tables I; workers and Cron D |
| Assistant (LLM) / STT / image similarity | Edge Functions | D |
| Stripe subscriptions | Webhook + `subscriptions` | D |
| Account deletion (Apple requirement) | `delete-account` | D (before Beta) |
| EU hosting | Project in `eu-central-1` (Frankfurt) | **actually verified** |
| Backup/PITR/monitoring | settings | S |

---

## 7. Backend modules in detail

### 7.1 Identity (Auth)

**Flow:**

1. The app calls anonymous sign-in with a CAPTCHA (or Turnstile) token [S6].
2. A Trigger on `auth.users` creates a `profiles`, `user_preferences`, and `notification_preferences` row with default values (implemented and tested in the attached Migration). **[General]**
3. When an account is desired: link an identity (email or social provider) to the same user, so `user_id` stays the same and saved items remain. Then **refresh the session** [S6, S7].
4. Signing into an **existing** account from a device that has an anonymous user: the two users are different, so the anonymous user's data (saved items/preferences) must be merged into the account via a backend function the app calls before switching. The docs mention the need for merging without providing a ready mechanism [S6]. **[Suggestion]**

**Abuse controls:**

- CAPTCHA enabled on anonymous sign-in; and the default limit of 30 requests/hour/IP is reviewed against the reality of shared mobile networks (many people may share one IP) [S6].
- Periodic cleanup task (Cron) for inactive anonymous users, **duration is temporary** and adjusted after measuring user return [S6]:

```sql
-- draft: scheduled via pg_cron and tested before activation
delete from auth.users
where is_anonymous is true
  and coalesce(last_sign_in_at, created_at) < now() - interval '30 days';
```

- **Limit saving for anonymous users** (e.g. a max number of saved items) via a Trigger to prevent table inflation. **[Suggestion]**

### 7.2 Catalog import (Ingestion)

**Goal in MVP:** one or two real sources or a licensed Dataset, with the same structure that will later carry "hundreds of catalogs" (principle P9). We do not claim to have hundreds of integrations (MB 6.1).

**Stages (based on [S18, S10]):**

```text
Cron ─► feed_jobs queue ─► "fetch" worker: loads the file/page into Storage (raw)
                          ─► "parse" worker: reads a batch (N rows) ─► validate each row ─► feed_staging
                          ─► "merge" worker: Upsert variants ─► offers, images, and Variants
                          ─► "hide absent" (only after passing validation)
                          ─► close the run merchant_feed_runs
                          ─► (P3) add Embeddings tasks
```

**Rules:**

1. **An Adapter per source** converts the partner's format into a unified format; the rest of the pipeline does not know the partner.
2. **Small batches** to stay under the CPU limit (2 seconds) and the wall-clock duration [S8]. Very large files may need an external worker instead of an Edge Function; decided when measuring the first real file. **[Suggestion]**
3. **Duplicate delivery:** every task checks the run status before working, so re-delivering a completed message has no effect [S18].
4. **Per-row validation:** a bad row is logged in `feed_staging.row_error` and does not drop the file; and `items_failed` is computed.
5. **Source and time:** every offer carries `source_updated_at` (source time) and `last_checked_at` (our verification time).
6. **Do not automatically merge products from different stores** (MB 7.3).

**Upsert with skipping unchanged rows [S18] (draft):**

```sql
insert into public.products as p
  (merchant_id, external_product_id, title, description, brand, category, canonical_url, content_hash)
select s.merchant_id, s.external_product_id,
       s.payload->>'title', s.payload->>'description', s.payload->>'brand',
       s.payload->>'category', s.payload->>'url', s.payload->>'hash'
from private.feed_staging s
where s.run_id = $1 and s.row_error is null
on conflict (merchant_id, external_product_id) do update
  set title = excluded.title, description = excluded.description,
      brand = excluded.brand, category = excluded.category,
      canonical_url = excluded.canonical_url,
      content_hash = excluded.content_hash,
      is_active = true, updated_at = now()
  where p.content_hash is distinct from excluded.content_hash
     or p.is_active = false;      -- reactivates a product that returned to the file
```

**Hiding the absent (not deletion) after file validation:**

```sql
-- execution conditions in the worker before this query:
--  1) the file is complete (full feed) and passed validation,
--  2) row count is within a reasonable range vs. the previous run (the range is measured, not guessed),
--  3) the percentage of bad rows is below a threshold set after the Baseline.
update public.products p
set is_active = false, updated_at = now()
where p.merchant_id = $2 and p.is_active
  and not exists (
    select 1 from private.feed_staging s
    where s.run_id = $1 and s.merchant_id = p.merchant_id
      and s.external_product_id = p.external_product_id
      and s.row_error is null);
```

If any condition fails, the run is marked `rejected`, the catalog stays as is, and the team is alerted. **A truncated file must not hide half the store** [S18]. (If the file grows so large that this query slows down, a `last_seen_run_id` is added to `products`. **[Suggestion]**)

**Freshness and availability verification before display (achieves principle P4):**

- **Level 1 — validity period:** a product does not enter `feed_candidates` unless the offer is `available` and `last_checked_at` is within the partner's `freshness_ttl` (7.3). Anything beyond that effectively becomes `unknown` in the UI.
- **Level 2 — priority update:** products that are candidates to appear or that are saved get a faster update than the rest (a priority queue) if the source supports checking a single product.
- **Level 3 — at-display check:** only implemented if the partner provides a fast and permitted API; otherwise Level 1 remains the guarantee.
- The default `freshness_ttl` duration (24 hours in the DDL) is a **temporary value**, not a recommendation, and is adjusted after measuring the rate of price change for each partner.

**Cron and queue (draft, changes according to the pgmq/Queues interface in your project):**

```sql
select pgmq.create('feed_jobs');
select cron.schedule('enqueue-due-feeds', '*/15 * * * *',
  $$ select private.enqueue_due_feeds() $$);   -- function that adds a message for each due partner
```

Schedules and queues are defined in Migration so environments match [S21].

### 7.3 Feed and ranking (Feed v0)

**Principle:** transparent, measurable rules (P7). It is not described as "smart" or "learning" as long as it is fixed rules.

**Candidate set (View with `security_invoker`):**

```sql
create view public.feed_candidates with (security_invoker = true) as
select p.id as product_id, o.id as offer_id, p.merchant_id, p.category, p.brand,
       o.country_code, o.currency_code, o.price_amount, o.last_checked_at
from public.products p
join public.product_offers o on o.product_id = p.id
join public.merchants m on m.id = p.merchant_id
where p.is_active and m.is_enabled
  and o.availability_status = 'available'
  and o.last_checked_at > now() - m.freshness_ttl;
```

**Ranking factors (from MB 6.3) and how they translate:**

| Factor | Implementation | Status |
|---|---|---|
| Availability in the user's market | Condition in the View + `country_code` | hard (filter) |
| Category/interest fit | Matching `category/brand` with `user_preferences` gives a weight | weight |
| Verification freshness | Higher weight the closer `last_checked_at` is | weight |
| Similarity to saved items | v1 later (requires Embeddings or category matching) | later |
| Diversification | Cap per partner/category within the page | rule |
| Reducing repetition | `not exists` on `user_seen_products` | filter |

**Weights** are stored in a config table (`ranking_config`) rather than in code, so they change without an app release (MB 6.3 principle). Their initial values are **experimental** and adjusted after a Baseline.

**Pagination (Keyset not OFFSET) — modified in v1.1:** a keyset on `score` changes during the session (verification freshness and preferences) and repeats a product or loses it between pages. Therefore in v0: eligibility is a filter, and ranking is `k = md5(feed_session_id || product_id)`, with the cursor `(k, product_id)` using row-wise comparison. An eligible product does not move in the ranking during the session, and one that loses eligibility disappears without shifting others. **[Tested: 25 products in 3 pages with no repetition or loss]**

When weights (fit/freshness) are introduced, they are entered as stable **buckets** at the beginning of the sort key instead of a continuous value, and `md5` remains the tiebreaker inside the bucket. **[Suggestion — not implemented]**

**Within-page diversification (algorithm, not full SQL):**

1. Fetch the best `limit × k` candidates after the cursor (and exclude seen ones).
2. Apply the partner/category cap **inside this window** (`row_number` with partitioning).
3. Return the first `limit` items; the cursor is from the last returned item; what was excluded by the cap remains eligible for the next page.

(`k` and the cap values are temporary and adjusted by measurement.)

**Stability:** the same `feed_session_id` gives a consistent ordering across pages, and a new session gives a different ordering (pgTAP test). And the reference function `get_feed_v1` in the attached Migration **does not yet apply** diversification or weights.

**Measured performance limits (v1.2):** the `md5(...)` ranking does not benefit from an index, so every page re-sorts all eligible candidates. Local measurement on Postgres 16 (numbers for relative indication, not for Supabase hardware): 10k eligible ≈ 28 ms per page, 100k ≈ 260 ms, 300k ≈ 1.3 seconds. Suitable for MVP data (thousands of products per market) **and unsuitable** when scaling to hundreds of catalogs. **Scaling path (suggestion, only a prototype was tried):** a `shuffle_key double precision` column on `product_offers` with a partial index `(country_code, shuffle_key, id) where availability_status = 'available'`, and a per-session rotary offset derived from `feed_session_id`, with the cursor `(vk, id)`, so the key is read in index order. The prototype gave ≈ 117 ms at 300k (≈ 89 ms for a rare market at 1%), i.e. about 11× faster, and it still scales slightly with size and needs fetching extra quantity to compensate for what is excluded (seen/stale). Implemented before adding the first large real partner, and does not change the contract.

**Performance:** before any optimization, run `EXPLAIN ANALYZE` on `get_feed_v1` with and without RLS, and review Performance Advisor [S2, S15]. The indexes proposed in 5.2 are only a starting point.

### 7.4 Text search (P1)

- **Primary path:** full-text search in Postgres (FTS) on title, brand, and category, with `pg_trgm` for simple spelling correction, and filters (price, category, partner, market). **[General]**
- **Languages:** a catalog with four possible languages (MB 2.3) means one language configuration is not enough. The simplest option: `simple` after removing diacritics, and the most accurate: a language configuration per product. Decided after confirming Beta languages (open question). **[Suggestion]**
- **Known trap:** the `unaccent` function is not Immutable, so it does not work directly inside a generated column or an expression index. Solution: an Immutable wrapper function or updating the column via a Trigger. **[General — verified locally]**
- Search results have the same shape as the feed card and the same eligibility rules (availability and freshness).

### 7.5 Smart assistant (P2)

**Goal:** turn a natural-language request into a constrained query (MB 5.6, 6.4). The model does not write prices or confirm availability.

**Flow:** `assistant-query` (Edge Function, JWT verification enabled) ←

1. Check the daily quota from `assistant_usage` (lower limit for anonymous users).
2. Call the LLM provider with **JSON outputs conforming to a Schema** only (`category`, `color`, `brand`, `min_price`, `max_price`, `currency`, `needs_clarification`).
3. **Strict Schema validation** of the response; failure = "I didn't understand" response or fall back to regular text search.
4. Call `search_products_v1` **with a client carrying the user's `Authorization` header** and the public key, not the Secret key, so RLS and eligibility rules apply.
5. A short explanation is built from **the returned result fields** (a template or a model constrained to them).

```ts
// supabase/functions/assistant-query/index.ts — structural draft
Deno.serve(async (req) => {
  const authHeader = req.headers.get('Authorization')!;            // user JWT
  const publishable = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')!)['default']; // [S5]
  const db = createClient(Deno.env.get('SUPABASE_URL')!, publishable, {
    global: { headers: { Authorization: authHeader } },            // RLS applies
  });
  // 1) daily quota (via an RPC with limited background privileges or a Secret client in a separate function)
  // 2) LLM call with JSON output, short timeout and limited retries
  // 3) Schema validation; on failure: reply "not understood" or do a text search
  // 4) const { data } = await db.rpc('search_products_v1', filters)
  // 5) reply: { filters, items: data, explanation } — from data fields only
});
```

**Controls:**

- **Product texts are untrusted data:** a product description may contain malicious instructions; it must not be placed in the instruction position or executed as a command (Prompt Injection). **[General]**
- LLM keys are Edge Function secrets (limit 100 secrets, 48KiB per secret [S8, S9]); none of them in the app.
- Do not send unnecessary personal data to the provider; define the processing region, data processing agreement, and retention period (MB 11).
- Log consumption (tokens/cost) per user/day in `assistant_usage` to control cost (the Backend posting mentions "cloud costs").
- A kill switch in `app_config` to disable the assistant without an app release.

### 7.6 Voice and speech-to-text (P2)

The choice of provider was not researched here. The governing criterion from MB 5.5: **high quality** with user review of the text before searching. Two options compared at implementation time:

| Criterion | On device | Via cloud provider (`stt-proxy` proxy) |
|---|---|---|
| Privacy | Audio does not leave the device | Audio is sent to a third party: DPA and region/retention |
| Quality and languages | Varies across devices and languages | Generally higher and more consistent (measured) |
| Cost | zero on the server | cost per minute |
| Failure cases (MB 5.5) | covered by system services | adds network and quota failures |

**Hard rule:** the backend **does not store voice recordings**; it returns text only.

### 7.7 Image similarity (P3)

**Two modes:** (a) "similar products" for a product in the feed, which is cheaper because the vector is precomputed and needs no model at request time. (b) The user uploads an image, which is more expensive and has privacy considerations.

**Generation pipeline:** when a product image is added/changed ← a job in the `embedding_jobs` queue ← Cron batches it ← an Edge Function calls the image model and writes to `private.product_embeddings` [S11].

**Indexing and search:**

- **HNSW** index with `vector_cosine_ops` and it can be built from the start [S12].
- A CLIP model gives 512 or 768 dimensions depending on the version; the column dimension follows the adopted model and is not changed without regenerating all vectors [S13, S23].
- Searching with a market/availability filter needs `hnsw.iterative_scan` (disabled by default) otherwise results may be fewer [S12]. Experimented and measured.
- Results are approximate; their quality is monitored (MB 6.5) with fixed test queries.

**User-uploaded images:** may contain faces or personal data. Proposed: temporary processing and no storage, and a legal review before launch, especially with minors. **[Suggestion]**

### 7.8 Notifications (P2)

- **Storage:** `push_tokens` and `notification_preferences` (categories, quiet hours, timezone).
- **Triggers** (Backend posting: "push and alert triggers"): Cron schedule ← `notification_jobs` queue ← a worker selects eligible users (consent + category + within allowed hours + daily cap) ← sends via the notification service.
- **Types** (MB 5.9): new products within a user-chosen interest, saved-item status update, operational Beta messages, optional reminder.
- **User protection:** a cap on the number of notifications, no notification without explicit consent, and delete the token on permanent delivery failure.
- The sending service (Expo Push or other) is an implementation decision; the app is built with Expo (MB 2.1). **[General]**

### 7.9 Subscriptions (P3)

**Web path (the advertised primary, MB 5.11):**

1. `stripe-checkout` (Edge Function) **requires a user with an account** (checks `is_anonymous`) and creates a Stripe session, and saves the `customers` link ← the app opens the link.
2. `stripe-webhook` (Edge Function): deployed **without JWT verification** because Stripe does not send a JWT, **and the signature is the only line of defense** so it is verified before any action [S17, S25]. It reads the body as **raw text** then verifies [S26].
3. **Idempotency:** record `event_id` in `private.stripe_events` and skip duplicates [S26].
4. Update `subscriptions` (`status`, `current_period_end`) according to subscription events; it is never updated from the client.
5. The app **reads** the subscription status from `subscriptions` (RLS: own row only).

**In-App Purchase (backup, later):** fills the same `subscriptions` table with a different `provider` value after server-side receipt verification, so the source of truth remains one. Apple/Google terms vary across markets and need review at implementation time (MB 5.11).

### 7.10 Event ingestion (Analytics ingestion)

- `ingest_events_v1` (implemented in the Migration, and the only write path to `user_events`): accepts a batch, validates against a **whitelist** of event types and a maximum batch size, and inserts `user_id` from `auth.uid()` not from the input.
- **Open decision:** a dedicated product analytics tool, or Postgres only. Proposed: the state that serves ranking (seen/saved) in Postgres, and analytical events in the analytics tool or in a partitioned table with a retention policy (MB 10.1).
- Raw search texts and personal data are not stored in `metadata` by default.

---

## 8. Monitoring, operations, and backups

### 8.1 Metrics (no numeric targets before a Baseline — principle P8)

| Metric | Importance | Source |
|---|---|---|
| `get_feed_v1` time (latency distribution) | governs Swipe smoothness | Postgres logs/`pg_stat_statements` [S15] |
| Success rate of each partner run + number of bad rows | catalog health | `merchant_feed_runs` |
| Ratio of stale products | MB 10.2 definition | query on offers vs `freshness_ttl` |
| Queue depth and age | import/notification/Embeddings lag | Queues dashboard [S10] |
| Edge Function errors and 504/546 statuses | reveals CPU/duration limit breaches | function logs [S8] |
| Assistant consumption (tokens/cost/user/day) | cost control | `assistant_usage` |
| Anonymous user creation rate | reveals abuse | Auth logs |
| Database size, Egress, and storage | cost | project dashboard |

**Initial alerts:** a partner whose run fails consecutively, a queue growing without consumption, an unexplained spike in anonymous users, repeated Webhook failure, LLM cost above the cap.

**Logging note:** the official log limit is about 100 events/10 seconds per project and message length is 10,000 characters, so do not flood the logs with an event for every row [S8].

### 8.2 Backups and durability

- Disks have 99.8–99.9% durability by default; **Read Replicas** for availability outage resistance [S15].
- **PITR:** the decision is based on the **acceptable RPO**, not on database size (the old 4GB criterion is not the determinant). The Pro plan keeps daily backups for 7 days, and PITR is a paid add-on that requires a minimum compute tier and is not within the spending cap [S36]. **[Docs — check pricing at purchase]**
- **Backups do not include Storage files** [S36], so any raw Feed files or images stored in Storage need an independent strategy.
- **Actually test restoration** before Beta (the Backend posting mentions backups, and MB 11 requires a restore test).
- The free plan may be paused on inactivity so it is not suitable for production; support, Branching, and image transformations are in Pro and above [S14, S15, S16].

### 8.3 Secrets and accounts

- Secrets in Edge Functions (limit 100 secrets; grouped in JSON or stored in Vault when the limit is exceeded, with additional query cost) [S9].
- MFA on Supabase accounts, and more than one organization owner [S15].
- The Secret key is managed as one key per worker/function and rotated on a leak [S4].

---

## 9. Environments, migrations, and CI

**Three separate projects:** local (CLI), Staging, production. No production edits from the dashboard [S16].

**Workflow:**

1. `supabase init` then `supabase link`; and `supabase db pull --remote` to bring anything created via the dashboard into Migrations [S16, S32]. **(CLI v3: commands are local by default.)**
2. Every change is in a new Migration; **Grants and RLS in the same file** [S1].
3. `supabase db reset` rebuilds the local database from scratch to prove that Migrations alone suffice [S16].
4. `supabase test db` (pgTAP) tests run in CI on every Pull Request [S1, S16].
5. Deploy Staging from the `develop` branch, then production from `main` via GitHub Actions instead of the local machine [S16].
6. Generate TypeScript types (`supabase gen types --local` or `--remote` explicitly after v3) and check that they are up to date in CI; shared with the app to ensure contract agreement [S16].
7. **Branching** (preview environments per PR) is a Pro plan option [S16].
8. **Seed** data for the trial catalog in Staging/local (MB stage 0). Real production data is not copied to lower environments without anonymization.

9. **CLI v3 (November 2026)** [S32]: pin the CLI version in CI; use `--remote` and `--yes` with `db push` in automation; rename `[inbucket]` in `config.toml` to `[local_smtp]`; and if you use declarative schemas, the replacement for `db diff` is `supabase db schema declarative sync`. Check the release page before the first Pipeline.

**Safe contract release order:** backend first (additive), then the app, then remove the old after old versions are extinct (section 6.1).

---

## 10. Security review before Beta (January–February 2027)

The job posting mentions a "Beta version review and strengthening what is needed" phase. The founder builds most of the app with an AI tool, and the risk of this pattern is tables produced without RLS or open temporary policies, which Supabase static analysis tools warn about [S28]. The first review checklist:

| # | Item | How it is checked | Source |
|---|---|---|---|
| 1 | RLS on **every** table in any exposed Schema | Security Advisor + query on `pg_tables` | S1, S15 |
| 2 | Revoke default grants from `anon, authenticated` then grant only what is needed | check `information_schema.role_table_grants` | S1, S3 |
| 3 | No `using (true)` policy on a private table | read policies | S1 |
| 4 | Exposed schemas list does not contain `auth/storage/vault/realtime` | Data API settings | S3 |
| 5 | Views on private tables use `security_invoker` | check `pg_views` | S20 |
| 6 | No exposed Materialized Views | check | S20 |
| 7 | Definer functions: outside the exposed Schema, fixed `search_path`, `auth.uid()` check | check `pg_proc` | S20 |
| 8 | `EXECUTE` on new functions is revoked from `public, anon` and granted to `authenticated` explicitly; and `select` is granted to Views explicitly | `has_function_privilege` / pgTAP test (exists in `01_security...`) | S3, S29 |
| 9 | Anonymous session: CAPTCHA enabled + cleanup task + policies that do not assume "registered = account" | Auth settings + policy review | S6, S7 |
| 10 | Keys: Publishable only in the app, no `service_role` or Secret in the repo or package | code search + app package | S4 |
| 11 | Migration plan from old `anon/service_role` keys and updating `pg_net`/Webhooks to the `apikey` header | list of every key holder | S5 |
| 12 | Edge Functions: JWT enabled for functions called by the user; `verify_jwt=false` for functions called from Cron/pg_net (with Secret verification inside the function) and for `stripe-webhook` (signature mandatory) | `config.toml` + read functions | S17, S25, S30 |
| 13 | pgTAP tests with two users on every private table | `supabase test db` | S1 |
| 14 | Storage policies at the folder level = user id for any user upload (if any) | review `storage.objects` policies | S28 |
| 15 | Indexes on columns used in policies + wrapping `auth.uid()` | Performance Advisor + review | S2, S15 |
| 16 | `statement_timeout` for the `authenticated` role | role settings | S27 |
| 17 | Backup and PITR enabled and a restore tried | restore test | S15 |
| 18 | MFA on Supabase accounts and more than one owner | settings | S15 |
| 19 | Account deletion works and cascades to all tables | manual and automated test | MB 11 |
| 20 | `app_config` has `min_supported_app_version` and kill switches | check | section 6.1 |
| 21 | Disclosure of affiliate links and image usage rights (terms of each network) | contract review | MB 5.10 |
| 22 | Digital age of consent and age gate per market (France 15, Belgium 13, Switzerland needs verification) | legal review | S19 |
| 23 | Every foreign key has an index starting with its column (anonymous-user deletion and account deletion) | pgTAP test (exists) | S1 + local measurement |
| 24 | Workers reach `private` via a direct Postgres connection; no `private` in Exposed schemas; and Authenticated has no USAGE on it | Data API settings + pgTAP test (exists) | S31 |
| 25 | Queues: retry cap + Dead-Letter + monitoring `net._http_response` + "Expose Queues" off | review settings and workers | S34 |
| 26 | European hosting region **specified** (not the generic "Europe" option) and DPA signed and archived | project settings + document | S35 |
| 27 | CAPTCHA/app attestation on mobile tested on real devices, and the enforcement rollout does not break old versions | device testing | S38 | [Database functions (Supabase)](https://supabase.com/docs/guides/database/functions) | database functions for heavy operations and Edge for response time | official |
| S39 | [Database vs Edge Functions (CloseFuture)](https://www.closefuture.io/blogs/supabase-database-vs-edge-functions) and [Supabase troubleshooting](https://smithery.ai/skills/jeremylongshore/supabase-advanced-troubleshooting) | general rule and Cold start due to package size | community |
| S37 |
| 28 | `user_events` has no client Grants, and the only path is `ingest_events_v1` | pgTAP test (exists) | test |

---

## 11. Implementation plan linked to MB stages

Stages 0–6 are the stages in MB section 12. The **B-Audit** row precedes Beta and coincides with the announced "January–February 2027 review".

| MB stage | Mobile work (MB) | Backend work | Completion criterion |
|---|---|---|---|
| **0 — Assumptions** | offer category, Swipe, screens | settle the identity and age questions; licensed catalog Seed; Dev/Staging projects; `supabase/` structure | Schema 5.2–5.3 works with `db reset`; RLS tests for catalog and saved items are green |
| **1 — Core Feed** | Expo, navigation, Feed, images | anonymous session+CAPTCHA; `feed_candidates` and `get_feed_v1` (v0); `app_config`; Publishable keys | the app fetches a feed with no Secret key; no stale products in the feed |
| **2 — Product Actions** | detail, save, partner link | `get_product_v1`, `saved_products`, `user_seen_products`, `ingest_events_v1` | save/unsave is stable; core events are logged once |
| **3 — Search & Localization** | search, filters, Locale/Currency | `search_products_v1`, FTS, `user_preferences`, `ranking_config` weights, `feedback` | search respects availability, freshness, and market |
| **4 — Smart Input** | STT, assistant UI | `assistant-query` with JSON outputs and Schema validation; quotas; STT decision | the assistant does not show price/availability outside the database (automated test) |
| **5 — Beta Readiness** | Crash, Push, device tests | **B-Audit (section 10)**; push worker; `delete-account`; PITR; metrics dashboard; alerts | all section-10 items pass or their exception is documented; a restore is tested |
| **6 — Advanced** | integrations, similarity, subscriptions | real Adapters+Cron+Queues; Embeddings+HNSW; Stripe Webhook | the first real partner runs unattended for a week; web subscription works with signature and Idempotency |

---

## 12. Traceability matrix: Backend posting ← this document ← MB

| From the Backend posting (MB 2.2) | Section here | Section in MB |
|---|---|---|
| Supabase/Postgres in the EU: data model, Auth, RLS, Storage | 1, 4, 5, 7.1, 10 | 6.6, 7, 11 |
| Hundreds of partner catalogs via APIs and Affiliate feeds | 7.2 | 6.1 |
| Live stock, sizes, and prices; verification before display | 5.2, 7.2 (the three levels), 7.3 | 6.2 |
| Ranking and recommendation engine from written specs | 7.3 | 6.3 |
| LLM integration for the assistant | 7.5 | 5.6, 6.4 |
| Image similarity search | 7.7 | 5.7, 6.5 |
| Web subscriptions (Stripe) | 7.9 | 5.11 |
| Notification and alert triggers | 7.8 | 5.9 |
| Security and GDPR including minors | 3.12, 7.1, 10 | 5.14, 11 |
| Backups, monitoring, and cloud costs | 8 | 11 |
| Product analytics and Beta dashboard | 6.4, 7.10, 8.1 | 5.13, 10 |
| Interview question: how each user sees only their data | 5.1, 5.5, 10 | 6.6 |
| Interview question: data path from many sources | 7.2 | 6.1 |

---

## 13. Sources and verification status

**Date:** collected on 17 December 2026. **Priority** to official Supabase documentation pages; **community** (blogs and repositories) is used as an indicator and experimented with before adoption.

| ID | Source | Use | Type |
|---|---|---|---|
| S1 | [Row Level Security](https://supabase.com/docs/guides/database/row-level-security) | enabling RLS, revoking grants, policy per operation, pgTAP tests, Views | official |
| S2 | [RLS performance](https://supabase.com/docs/guides/database/postgres/row-level-security-performance) | wrapping functions, indexes, explicit filter, measurement | official |
| S3 | [Securing your API](https://supabase.com/docs/guides/api/securing-your-api) | Grants, table exposure, dedicated Schema, function execution | official |
| S4 | [API keys](https://supabase.com/docs/guides/api/api-keys) | Publishable/Secret, roles, deprecation | official |
| S5 | [Migrating to new API keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys) | key migration, `apikey` in `pg_net`, Edge variables | official |
| S6 | [Anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous) | anonymous, CAPTCHA, limit, cleanup, merging | official |
| S7 | [Restrict anonymous access](https://supabase.com/docs/guides/auth/auth-anonymous/access-control.md) | `is_anonymous`, Restrictive policies, session refresh | official |
| S8 | [Edge Functions limits](https://supabase.com/docs/guides/functions/limits) | CPU 2 seconds, timeout, duration, secrets, logs | official |
| S9 | [Edge secrets limit workaround](https://supabase.com/docs/guides/troubleshooting/working-around-the-edge-function-secrets-limit) | grouping secrets and Vault | official |
| S10 | [Queues](https://supabase.com/docs/guides/queues) and [Background jobs FAQ](https://supabase.com/kb/faqs/background-jobs/background-job-processing) | pgmq, delivery guarantee, Cron | official |
| S11 | [Automatic Embeddings](https://supabase.com/blog/automatic-embeddings) | Embeddings generation pipeline with queue and Cron | official (blog) |
| S12 | [HNSW indexes](https://supabase.com/docs/guides/ai/vector-indexes/hnsw-indexes) | HNSW, filtering, `iterative_scan` | official |
| S13 | [Image search with CLIP](https://supabase.com/docs/guides/ai/examples/image-search-openai-clip.md) | image search example | official |
| S14 | [Storage image transformations](https://supabase.com/docs/guides/storage/serving/image-transformations) | image transformations and WebP and plan limits | official |
| S15 | [Production checklist](https://supabase.com/docs/guides/deployment/going-into-prod) and [Security checklist](https://supabase.com/docs/guides/security/production-checklist) | reviews, PITR, plans, MFA | official |
| S16 | [Managing environments](https://supabase.com/docs/guides/cli/managing-environments) and [Deployment](https://supabase.com/docs/guides/deployment/ci) | Migrations, CI, Branching | official |
| S17 | [Stripe webhooks example](https://supabase.com/docs/guides/functions/examples/stripe-webhooks) | signature verification | official |
| S18 | [Product catalog import backend (Encore)](https://encore.dev/articles/ecommerce-product-catalog-import-backend) | catalog import principles | engineering blog (secondary) |
| S19 | [Digital age of consent (GDPR Local)](https://gdprlocal.com/digital-age-of-consent-under-the-gdpr/) · a: [Europe Consommateurs](https://www.europe-consommateurs.eu/?p=873) · b: [Bird & Bird — Belgium](https://childreninthedigitalworld.twobirds.com/home/belgium) | 16 default and 13 minimum; France 15; Belgium 13 | secondary (consumer body and law firm) |
| S20 | [Supabase agent skills (SKILL.md)](https://raw.githubusercontent.com/supabase/agent-skills/main/skills/supabase/SKILL.md) | Views and Definer and Schemas | Supabase repository (guidance) |
| S21 | Two community articles: [Queue worker (Sucipto)](https://dev.to/suciptoid/build-queue-worker-using-supabase-cron-queue-and-edge-function-19di) and [Background jobs tested locally](https://dev.to/hugo_rus_630dd942fcf7cc62/supabase-background-jobs-tested-locally-cron-queues-http-from-sql-and-webhooks-3jm5) | Cron→pg_net→Edge→Queue pattern and Migrations | community |
| S22 | [Supabase Vector module](https://supabase.com/modules/vector.md) | HNSW dimension limit | official |
| S23 | [Image-based product search on Postgres+pgvector (Tencent Cloud)](https://www.tencentcloud.com/document/product/409/78754) | CLIP at 768 dimensions and hybrid search | cloud provider (secondary) |
| S24 | [Storage resizing & Smart CDN](https://supabase.com/blog/storage-image-resizing-smart-cdn) | caching and pricing | official (blog) |
| S25 | [Stripe webhook 401 on Edge Function](https://dev.to/webhookproof/stripe-webhook-returns-401-on-a-supabase-edge-function-heres-the-fix-and-the-step-after-it-1b1k) | `verify_jwt=false` for the Webhook | community (relays docs) |
| S26 | [Stripe webhook security (DEV)](https://dev.to/whoffagents/stripe-webhook-security-signature-verification-idempotency-and-local-testing-1lk3) | raw text and Idempotency | community |
| S27 | [supabase-prod-checklist (SKILL)](https://raw.githubusercontent.com/jeremylongshore/claude-code-plugins-plus-skills/HEAD/plugins/saas-packs/supabase-pack/skills/supabase-prod-checklist/SKILL.md) | `statement_timeout` | community |
| S28 | [supabase-rls-check (PyPI)](https://pypi.org/project/supabase-rls-check/0.4.0/) and [Vibelocked #5](https://buttondown.com/vibelocked/archive/vibelocked-edition-5-anonymous-supabase-users/) | common mistakes: missing RLS, Storage, anonymous users | community |
| S29 | [Securing your API](https://supabase.com/docs/guides/api/securing-your-api) and [article about 30 October](https://dev.to/davekurian/supabase-data-api-exposure-changes-on-30-october-grant-tables-explicitly-2pe7) | no automatic exposure (30 May/30 October 2026), EXECUTE to PUBLIC | official + community |
| S30 | [Securing Edge Functions](https://supabase.com/docs/guides/functions/auth) | `verify_jwt=false` + `auth: 'secret'` for Cron/Webhook calls, and `@supabase/server` | official |
| S31 | [Edge Functions: Connect to Postgres](https://supabase.com/docs/guides/functions/connect-to-postgres) | direct connection via `SUPABASE_DB_URL` | official |
| S32 | [Supabase CLI v3](https://supabase.com/changelog/supabase-cli-v3.md) | default command changes and `--remote`/`--yes` | official (Changelog) |
| S33 | [Restrict anonymous user access](https://supabase.com/docs/guides/auth/auth-anonymous/access-control) | Restrictive + `is_anonymous` from `auth.users` | official |
| S34 | [Queues in production (DEV)](https://dev.to/mwiginton/supabase-queues-in-production-dead-letter-queues-retries-and-poison-messages-with-pgmq-28dp) and [Supabase Cron guide](https://crontap.com/guides/supabase-cron-jobs) | DLQ, Visibility Timeout, apparent Cron result | community |
| S35 | [Regions](https://supabase.com/docs/guides/platform/regions) and [GDPR](https://supabase.com/docs/guides/security/gdpr-compliance) and [DPA](https://supabase.com/legal/dpa) | regions and DPA | official + community article |
| S36 | [Database Backups](https://supabase.com/docs/guides/platform/backups) | daily backups, PITR, Storage not included | official |
| S37 | [Expo App Integrity](https://expo.dev/blog/expo-app-integrity) and [Turnstile with Supabase (DEV)](https://dev.to/aravind-govindhasamy/stop-bot-sign-ups-on-supabase-with-cloudflare-turnstile-5cpk) | CAPTCHA/app attestation on mobile, breaking old versions | community |

### 13.1 What remains unverified or needs confirmation before adoption

1. **Deprecation date of `anon/service_role` keys:** Supabase sources say "end of 2026" and "early 2027"; the most recent page is adopted, and the earlier is the reference for planning (the review was updated on 17 December 2026 and the discrepancy was not resolved).
2. **Exact pricing plans and limits** (Pro, image transformations, paid Edge Functions limits) change; the pricing page is reviewed at purchase.
3. **Hosting region and DPA (v1.2):** the actual `Serendy` project is in `eu-central-1` (Frankfurt), within the Union; the DPA remains unsigned/unconfirmed.
   - v1.1 notes (for reference): it was found that Supabase provides a DPA [S35] and that the generic "Europe" option may include regions outside the Union (London/Zürich), and the region cannot be changed after creation (third-party source) [S35]. Choose Paris, Frankfurt, Ireland, or Stockholm explicitly (suggestion; depends on launch markets). The DPA of LLM/STT/Embeddings providers **has not been reviewed**, nor has the `x-region` header to pin the Edge Functions region (mentioned in a third-party source only).
4. **Switzerland:** no review of the nFADP law or age of consent. **United States** (November 2027 launch): US laws were not researched.
5. **Affiliate network terms** regarding storing images, displaying them, and caching prices: not reviewed (determines the fate of 3.9 and 7.2).
6. **The exact pgmq/Queues interface** (function names and general schema) and the code examples here are **structural drafts** that have not been run.
7. **The default IP limit (30/hour)** may affect users on shared mobile networks; measured in Beta.
8. **Multilingual search** (FTS configurations for French, German, Dutch, and English): not researched in detail.
9. **`hnsw.iterative_scan`** (for filtered search on a rare market): officially documented and requires pgvector 0.8+; **not tested locally** because the available version in the test environment is 0.6.
10. **PostgREST and Data API behavior** (exposure, `db_pre_request`) and the actual Supabase platform: the attached tests run on Postgres 16 simulating roles and `auth.*` functions; running `supabase test db` on the local Supabase CLI is required before adoption.
11. Information about the automatic opening of serendy.ai and the Hacker News thread remains unverified (MB 15).

---

## 14. Open questions for the founder

1. Is the first path **anonymous then upgrade** (A3), or an account from the start? And what age gate is desired?
2. **Region settled:** the project is in `eu-central-1` (Frankfurt), within the European Union. Remaining: has a DPA been signed with Supabase?
3. Do the partners' terms allow **copying product images to Storage**, or must we stay on their links? (determines 3.9 and image transformations).
4. What is the **first real partner** and in what format (API or Feed file? size? update frequency?).
5. What is the **acceptable validity period** of availability/price data per partner? (determines `freshness_ttl` instead of the temporary 24 hours).
6. What is the preferred **provider** for LLM, STT, and Embeddings, and is processing within the European Union a requirement?
7. Are **personalized recommendations** from the start or general? (determines what behavior is logged and the retention policy).
8. Is storing **raw search text** allowed? (assumption here: no).
9. What is the **retention** policy for events and for inactive anonymous users?
10. Is a separate product analytics tool preferred over Postgres?
11. Does the current Serendy have any relation to a previous project of the same name as a dating app (MB 15)? (affects the privacy policy and trademark rights).
12. Is purchase **always at the partner**, or is a unified Checkout considered later? (radically changes the backend scope; assumption here: at the partner).

---

## Appendix C: what changed in v1.1 and test evidence

**What changed and why**

| # | Change | Reason | Evidence |
|---|---|---|---|
| 1 | Grants template for Views and functions (3.2, 5.1, 10-8) | the default changed, and Views and RPCs had no Grants in the draft | `permission denied for view feed_candidates`; and anon executes a new function by default (local test) |
| 2 | Worker access to `private` via direct connection (A10) | BYPASSRLS does not bypass Grants | `permission denied for schema private` for `service_role` (local test) |
| 3 | FK indexes (5.1, 10-23) | anonymous-user deletion and account deletion | 3.5 s ← 53 ms to delete 50 anonymous users with a million events (local) |
| 4 | `verify_jwt` for functions called from Cron (3.3, 10-12) | Secret key is not a JWT | S30 docs |
| 5 | CLI v3 (9) | default command changes | S32 |
| 6 | `user_events` via RPC only (5.5) | prevent bypassing the whitelist | pgTAP test |
| 7 | `is_permanent_user()` reads `auth.users` (3.4) | avoid 42501 failure after upgrade | S33 + test |
| 8 | Stable feed ranking (7.3, A12) | prevent repetition/loss between pages | pgTAP test: 25 products in 3 pages |
| 9 | Search column/index + `immutable_unaccent` (5.2) | absence of any search structure in the DDL | pgTAP test |
| 10 | Queues/region/backup/mobile (3.4, 3.7, 8.2, 13.1) | gaps in the draft | S34–S37 |

**Corrections during implementation (errors that actually occurred and were caught by tests)**

- Revoking `EXECUTE` from `authenticated` on a function used inside an RLS policy **breaks the policy**; the correct approach is to grant it while keeping `private` without USAGE (5.1).
- Ranking the feed by a wrong column (`order by 6`) broke the cursor; caught by the pages test.

**What was run and what was not**

- Run: the Migration then 59 pgTAP tests on Postgres 16 simulating roles and `auth.*` functions, with old-project permission defaults to prove the Migration does not depend on them. We deliberately broke the Migration in four ways (removed an index, granted anon on a function, granted anon on a View, disabled RLS) and seven tests caught them.
- Not run: `supabase test db` on the actual Supabase CLI; pgmq and pg_cron; pgvector 0.8 (`iterative_scan`); Stripe; any Edge Function.
- **Next step for the Migration:** `get_product_v1`, `search_products_v1`, `delete-account`, `subscriptions`/`stripe_events`/`assistant_usage`/`product_embeddings` tables, Cron scheduling and queues.

---

## Appendix D: what changed in v1.2

| # | Change | Reason | Evidence |
|---|---|---|---|
| 1 | Decision A13 and section 6.6: direct RPC, and Edge only for secrets and external services | question: Edge middleman or direct RPC | S38, S39, 7.3 measurement |
| 2 | Second Migration: `get_product_v1`, `list_saved_v1`, `set_product_action_v1`, `get_outbound_link_v1` | P0 was incomplete (detail, saved, actions, link) | 56 pgTAP tests |
| 3 | `products_read` policy shows a saved inactive product to its owner | MB 5.8: show "no longer available" instead of it disappearing | pgTAP test |
| 4 | Fetch `limit+1` to detect the end of the list (feed and saved) | an exactly full page gave a cursor then an empty page | caught by a test, and fixed |
| 5 | Feed performance limits and scaling path (7.3) | `md5` ranking scales linearly | 28 ms ← 260 ms ← 1.3 s |
| 6 | MVVM readiness (6.7) and implementation status table (6.8) | feature review request | design; **app code not reviewed** |

**What was run:** 116 tests (3 files) on the simulated Postgres 16. **What was not run:** any Migration on the actual Supabase project; `supabase test db`; Auth settings (Anonymous/CAPTCHA).

---

*End of the Backend Blueprint document.*
