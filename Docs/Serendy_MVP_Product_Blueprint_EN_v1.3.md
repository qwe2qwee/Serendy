# SERENDY — MVP Product Blueprint

## A reference document for rebuilding the product discovery experience as an MVP

**Version:** 1.3 (reviewed and linked to the Backend document)
**Companion document:** `Serendy_Backend_Blueprint_EN.md` (referred to here as **BB**)
**Date prepared:** December 17, 2026
**Last source verification:** December 17, 2026 (the two Wellfound postings were re-compared text-for-text in 1.2; see Section 15)
**Purpose:** A working reference for defining the product, features, user experience, MVP scope, and execution plan.

> **Important accuracy notice:** This document is based on two publicly posted job ads for Serendy on Wellfound: a Mobile ad and a Backend ad. It is **not** an official internal specification document. Throughout the document we distinguish three levels: **explicitly stated** in the two ads, **inference** from evidence, and **proposal** for building an MVP. Do not treat any inference or proposal as a fact about the product until the founder confirms it.

---

## Document Index

1. Executive Summary
2. Classification of Information by Degree of Certainty
3. Product Definition and Scope
4. Core User Journey
5. Mobile App Feature Map
6. Backend: Required Capabilities
7. Proposed Data Model
8. Proposed MVP Scope
9. Performance and Quality
10. Analytics and KPIs
11. Security, Privacy, and Operations
12. A Practical Execution Plan for Rebuilding
13. Questions That Must Be Resolved Before Scaling the Project
14. Conclusion and Proposed Decision
15. Sources and Verification Status
- Appendix A: Review Log (from 1.0 to 1.1)
- Appendix B: Review Log (from 1.1 to 1.2)
- Appendix C: Review Log (from 1.2 to 1.3)

---

## 1. Executive Summary

### 1.1 The Idea Closest to the Evidence

**Serendy is most likely an app for discovering products from multiple merchant and partner catalogues, through a fast, visual browsing experience, with text and voice search and an in-app assistant.**

A practical description of the idea:

> Discover products that may suit your taste and needs from multiple stores, through a fast visual feed and smart search and assistance tools.

This is closer to a **Product Discovery / Shopping Discovery App** than to a traditional online store that sells its own inventory.

> **Where did this inference come from?** The Mobile ad does not explicitly mention products or stores; it mentions a Swipe interface, fast image loading, and links to partner sites and apps. The commercial indication comes primarily from the Backend ad: hundreds of partner catalogues, affiliate APIs and product feeds, and live stock, sizes, and prices. The company itself describes the project on Wellfound as a "Stealth consumer app" without specifying its category.

### 1.2 The Stated Goal

The ad describes the product as a new consumer app designed to become a **daily habit** for the user, not just an app they open when needed.

This means that the product's success depends not only on having many products, but also on:

- Delivering useful and ever-renewing discovery.
- Making browsing fast and enjoyable.
- Reducing the effort needed to find something suitable.
- Making returning to the app valuable to the user.
- Sending the user to the partner store when they wish to buy.

### 1.3 What We Do Not Yet Know

The ads do not settle:

- Is the product specialized in fashion and clothing, or does it cover multiple consumer categories? (Mentioning sizes tips the balance toward fashion, but does not prove it.)
- What does each Swipe gesture mean specifically?
- Do recommendations learn automatically from each user's behavior?
- What are the precise tasks of the smart assistant?
- What are the benefits of the paid subscription?
- What exact languages will the first version support?

**MVP build decision:** Use a general data model for products, and you may choose a single category for the demo. Do not present the app as exclusively a fashion app unless that is confirmed.

---

## 2. Classification of Information by Degree of Certainty

### 2.1 Explicitly Stated in the Mobile Ad (verified against the published text)

| Feature | What the ad states | Practical meaning |
|---|---|---|
| React Native + Expo | The app is built with this technology | An iOS and Android app sharing the same code |
| Screens | Owning the app's screens | Implementing screens, navigation, and their states |
| Performance | Performance | Speed, stability, and UI responsiveness |
| Swipe interface | A swipe interface | Browsing products/content via cards |
| Fast image loading | Fast image loading | Image optimization, caching, and prefetching |
| Voice and text input | Voice and text input | Searching or interacting in two ways |
| High-quality speech-to-text | High-quality speech-to-text | Capturing audio and converting it into processable text |
| Push notifications | Notifications | Re-engagement and alerts |
| Links to partner sites/apps | Links to partners | Opening the store's site or app |
| In-app purchase | In-app purchase **as a fallback option** to the web subscription | The primary subscription is via the web, and native payment is an alternative path |
| App Store / Google Play builds and releases | Building and releasing the app | Preparing signing, versions, and releases |
| Crash and error alerts | Crash and error alerts | Monitoring production and responding to incidents |
| Analytics | Analytics | Measuring app usage and user behavior |
| In-app feedback | In-app feedback | Collecting reports and feedback from Beta users |
| Several languages and currencies | Several languages and currencies | Preparing the app for different markets |

### 2.2 Explicitly Stated in the Backend Ad (verified against the published text)

Ad title: Senior Backend Engineer (Supabase / Postgres). These details explain the services that support the Mobile experience:

| Backend capability | Meaning |
|---|---|
| Supabase / PostgreSQL hosted in the EU | A database and backend services hosted in the European Union |
| Data model, auth, RLS, storage | A data model, user identity, access-permission control, and file and image storage |
| Hundreds of partner catalogues | Collecting products from hundreds of partner catalogues |
| APIs and affiliate product feeds | Receiving product data via APIs or affiliate files/feeds |
| Live stock, sizes and prices | Tracking stock, sizes, and prices |
| Availability check before display | Verifying that each product is still available before displaying it |
| Ranking and recommendation engine | Ranking products and providing recommendations according to written specifications |
| LLM integration for in-app assistant | An in-app assistant based on a language model |
| Image-similarity search | Searching for visually similar products |
| Web subscriptions (Stripe) | Managing web subscriptions |
| Push and alert triggers | Triggers for notifications and alerts |
| Security, GDPR including minors' data | Security and privacy, including minors' data |
| Backups, monitoring, cloud costs | Backups, monitoring, and operating costs |
| Product analytics and beta dashboard | Product analytics and a dashboard for the beta version |

### 2.3 Inferences, Not Confirmed Facts

- The product is most likely an intermediary for discovering products from external stores, not a store that owns the inventory.
- The revenue model may rely on Affiliate Marketing, because the ad mentions affiliate feeds and partner links, in addition to web subscriptions.
- There may be personalization based on the user's taste, but the level of machine learning is unknown.
- Fashion may be an important category because sizes are mentioned, but nothing proves the domain is limited to it.
- The daily goal may be achieved through an ever-renewing feed, notifications, and recommendations, but the retention mechanism was not explained.
- The possible languages for the first version: the announced markets (France, Switzerland, and Belgium) suggest French, German, Dutch, and English, and the currencies are EUR and CHF, then USD upon entering the US market. This is an inference from geography only and is not announced.

### 2.4 Announced Launch and Operations Context (verified)

This information appeared explicitly in the two ads, and it helps to understand the scale of the target version:

| Topic | What the two ads state |
|---|---|
| Timeline | Beta from March 1, 2027 in France, Switzerland, and Belgium. Launch in the three countries at the end of August 2027. Then the rest of Europe and the United States in mid-November 2027. |
| Funding | Self-funded until a planned funding round in 2027 to build the team. |
| Build method | The founder builds most of the app using Claude Code, and the role of the two engineers is to make it production-ready, ship it, and operate it. |
| Team structure | Two separate engineers: Mobile owns the app, and Backend owns everything behind it. Each reviews the other's work before any release, and each is a backup for the other. |
| Operating rhythm | A weekly review every Friday with a short report against goals (KPIs) for each role. During Beta, one of the two engineers is available daily on a rotating basis. |
| Work phases | January–February 2027: reviewing the Beta version and strengthening what is needed. From March 1 to the end of May 2027: running Beta while preparing partner integrations for launch (this may include the United States). From July 2027: the possibility of a permanent part-time or full-time role. |
| Contract type | Part-time freelance until July, with the possibility of a paid trial period. |
| Stated constraints | Remote work only, no visa sponsorship, no relocation, preferred time zone CET, and collaboration hours from 1 to 5 PM. |
| Application deadline | Until December 22, 2026, and the final decision by January 15, 2027. |
| Incentives and collaboration | Stock options vesting over 4 years for permanent roles, and an in-person meetup for a few days every 4 weeks. |

Application questions announced in the two ads (useful for understanding what the product considers critical):

- **Mobile:** An App Store rejection and how it was handled, how you keep a React Native app fast with large image feeds, and a production incident you handled.
- **Backend:** A data path from many sources, how you ensure in Supabase/Postgres that each user sees only their own data, and a production incident you handled.

---

## 3. Product Definition and Scope

### 3.1 Product Vision

For the user to have a single place through which they discover suitable products from different stores, without needing to open each store and search it individually.

### 3.2 The Problem the Product Tries to Solve — Hypothesis

The user may face:

- Difficulty discovering new products that suit their taste.
- The need to move between many stores.
- Search results that do not reflect what they actually mean.
- Difficulty finding a similar alternative to a product they saw.
- Wasting time browsing and comparing.

### 3.3 Proposed Value

**Discovery first, purchase at the partner.**

The app helps with discovery and selection, then guides the user to the partner store to complete the purchase, unless another payment path is proven to exist.

### 3.4 What Is Not Confirmed to Be Part of the Product

Do not assume the existence of:

- A unified shopping cart for all stores.
- A unified Checkout inside Serendy.
- Shipping and returns management.
- Inventory owned by Serendy.
- A social network or user posts.
- A Try-on or virtual fitting experience.
- Outfit styling or Stylist AI.
- A loyalty or points program.

Any of these can be added later if the need is confirmed, but they are not part of the available evidence.

---

## 4. Core User Journey

### 4.1 The Proposed Journey

1. The user opens the app.
2. They see a visual feed of products.
3. They swipe the cards to explore other products.
4. They open a product they liked to see its details.
5. They save the product or navigate to the partner's site/app.
6. They can search by typing a description or speaking it.
7. They return later to saved products or to discover new items.

### 4.2 Journey Diagram

```text
App Open
   |
   v
Discover Feed
   |
   +---- Swipe / Browse ----> Next Product
   |
   +---- Tap Product -------> Product Detail
   |                              |
   |                              +--> Save Product
   |                              |
   |                              +--> Open Partner
   |
   +---- Text Search -------> Search Results
   |
   +---- Voice Input -------> Speech-to-Text -> Search
   |
   +---- Saved Items -------> Saved Products
```

### 4.3 Swipe Behavior

The ad mentions a Swipe Interface only and does not specify the meaning of the directions. Therefore, a clear behavior must be chosen for the MVP and documented as a design decision.

An actionable proposal:

- Swipe up or a Next button: skip the product.
- A Save button or a swipe in a specific direction: save the product.
- Tap: open the details.
- A clear CTA: navigate to the store.

Do not use right/left semantics before you settle them in design; what matters is that the gesture is understandable and usable by both gesture and buttons (for accessibility reasons as well).

---

## 5. Mobile App Feature Map

### 5.1 Discover Feed

**Priority: P0 — the core of the MVP**

Required:

- Displaying product cards with clear images.
- The product title.
- The price and currency.
- The store/partner name.
- The availability status when reliable data exists.
- A Swipe or Next interaction.
- Opening the details page.
- Saving the product.
- Loading the next page without noticeable stutter.

UI states:

- Loading.
- Feed populated.
- Empty feed.
- Network error.
- Image failed.
- No more items.
- Product unavailable.

Acceptance criteria:

- The UI does not freeze when moving between cards.
- The failure of a single image does not break the feed.
- No price or availability is shown as fresh if it has not been verified.
- Products are not annoyingly repeated within a short session.

### 5.2 Product Card

Proposed fields:

- A primary image.
- The product name.
- The brand, if any.
- The price.
- The currency.
- The store name.
- The availability badge when reliable.
- A save button.
- An action to open the details.

Do not crowd the card with details; the goal is fast discovery.

### 5.3 Product Detail

Proposed content:

- Product images.
- The product name.
- The brand, if available.
- A short description.
- The price and currency.
- Sizes or options, if relevant.
- The availability status and the date of the last verification.
- The store name.
- A visit-store button.

Note: Do not display sizes for all product types; make them optional Variants.

### 5.4 Text Input / Search

The existence of text input is explicitly stated.

MVP:

- A search field.
- Submitting a natural phrase.
- Basic search over the product name, description, category, and brand.
- Simple filters such as price, category, and store.
- Clear results with no-results states.

An illustrative example:

"I'm looking for a black bag for less than 80 euros."

In the first version, the request can be converted into specific search keywords and filters instead of building a complex Agent.

### 5.5 Voice Input & Speech-to-Text

Explicitly mentioned in the ad, with a requirement for high quality in speech-to-text.

The flow:

1. The user taps the microphone button.
2. They grant microphone permission when needed.
3. Recording begins.
4. A recording indicator appears.
5. The system converts speech to text.
6. The user can review and edit the text.
7. They submit the text to search.

Necessary states:

- Permission denied.
- No speech detected.
- Recording cancelled.
- Transcription failed.
- Unsupported language.
- Network unavailable.

MVP proposal: Voice can be deferred to P2 if the first goal is to prove the core discovery loop, but it is a Feature announced within the responsibilities of the Mobile role and must be included in the roadmap.

### 5.6 In-App Assistant

The details of the assistant are not specified in the two ads. What is announced (in the Backend ad) is LLM integration for the in-app assistant.

A proposed initial function:

- Understanding the user's request.
- Extracting the category, color, price, and brand when mentioned.
- Converting the request into a disciplined search query.
- Displaying matching products.
- A brief explanation of why the result is suitable, if the data allows.

Do not let the assistant invent the price, availability, or specifications that do not exist in the product catalogue. Product data comes from the database/source, not from the model's guess.

### 5.7 Image Similarity Search

Mentioned in the Backend ad.

The conception:

1. The user selects an image or a reference product.
2. The system extracts a visual representation of the image (Image Embedding).
3. It searches the product image representations.
4. It displays the closest results.
5. The user can filter the results by price, category, or store.

This is an advanced feature; do not put it in P0 unless you already have an Embeddings service, a visual search index, and a suitable image catalogue.

### 5.8 Saved Items

Not mentioned by name in the Mobile ad, but it is a logical MVP feature for a product discovery experience.

- Save the product.
- Unsave.
- Display saved products.
- Open product details.
- Show the current availability status when available.

Classify it as an **MVP proposal**, not a confirmed requirement from the ad.

### 5.9 Push Notifications

Explicitly mentioned (the app: notifications, and the Backend: notification and alert triggers).

Possible types:

- New products within an interest the user selected.
- An optional return reminder.
- A status update for a saved product, if the data is available.
- Operational Beta messages.

Do not send many or irrelevant notifications. Add consent and control settings and appropriate timing.

### 5.10 Partner Links / Deep Links

Explicitly mentioned.

Required:

- Opening the product link at the partner.
- Opening the installed app if the link supports it.
- Returning to the app after opening the link.
- Logging the outbound click for analytics.
- Handling invalid links or stores unavailable in the user's country.
- Clearly disclosing that some links may be commission links (Affiliate), in accordance with the requirements of the target markets (verify the required legal wording).
- Ensuring that the partner's or network's terms allow displaying product images and descriptions inside the app.

It must be made clear that the purchase may be completed outside the app.

### 5.11 Subscriptions & In-App Purchase

The ad mentions web subscriptions (Stripe, in the Backend ad) and In-App Purchase **as a fallback option** for them (in the Mobile ad). That is, the announced primary path is the web.

There are no confirmed details about:

- The price.
- The subscription duration.
- The paid benefits.
- Usage limits.
- The countries where the subscription is available.

Therefore, do not invent Premium Features. In the MVP, payment can be deferred until the paid value, the stores' requirements, and current Apple/Google policies become clear, as they differ between markets and change.

### 5.12 Localization: Languages & Currencies

Explicitly mentioned.

Required:

- Separating UI strings from the code.
- Formatting prices according to Locale.
- Storing the price as a numeric value with a Currency Code.
- Not assuming that the currency symbol alone is sufficient.
- Supporting differences in decimal separators and text direction when needed.
- Tying availability and price to a specific market/country when the information is available.

The announced markets and timeline: Beta in France, Switzerland, and Belgium from March 1, 2027, launch in the three countries at the end of August 2027, then the rest of Europe and the United States in mid-November 2027.

An inference (not announced): The three markets suggest French, German, Dutch, and English, and the currencies EUR and CHF. The exact languages must be confirmed.

### 5.13 Analytics, Crash Alerts & In-App Feedback

All explicitly mentioned.

Proposed Analytics events: the sole reference list is in Section 10.1 (it was duplicated here in a different form in 1.1).

In-app feedback:

- The type of feedback.
- A description of the problem.
- The screen/path of the problem.
- The app version.
- The submission time.
- Attaching non-sensitive diagnostic data with consent.

Crash monitoring:

- Crash detection.
- Tracking the app version.
- Alerting the team.
- Linking the error to the affected path without leaking personal data.

### 5.14 Identity, Sign-Up, and Age (a gap in 1.1)

Saving, preferences, and RLS policies all assume the existence of a `user_id`, but the document did not specify how the user obtains one. This is a decision that precedes P0.

The options:

- **An anonymous session (Anonymous Sign-in in Supabase):** Faster entry, works with RLS and saving products, and can be linked to an account later.
- **Email or social sign-up:** Clearer for retaining the user across devices, but it adds friction. Review Apple's current terms for sign-in options when adopting an external provider.

And since the Backend ad explicitly mentions minors' data, it must be settled: is the user's age or age group requested, and what happens with a user younger than the permitted threshold? The digital consent age differs between the target countries. On December 17, 2026 I verified from secondary sources: **France 15 years, and Belgium 13 years**; as for **Switzerland, it is unverified** (it is not in the European Union and has its own law). This applies when consent is the legal basis for processing, and it is not legal advice: consult a specialist before Beta (see BB 3.12).

**Anonymous session safeguards (from Supabase research, see BB 3.4 and 7.1):** An anonymous user uses the `authenticated` role, so it passes any policy written for "logged-in" users. Enable CAPTCHA, schedule a periodic cleanup of anonymous users (Supabase does not delete them automatically), and call session refresh after linking an identity, otherwise requests will fail with the error `42501`.

**MVP proposal:** An anonymous session with the ability to upgrade to an account, and account and data deletion from inside the app from the start.

---

## 6. Backend: Required Capabilities

### 6.1 Product Catalogue Aggregation

This is one of the most important capabilities of the system.

Required:

- Importing data from APIs or Affiliate Feeds.
- Unifying the different partners' data formats.
- Validating the required fields.
- Removing duplicates.
- Linking images, products, and stores.
- Retaining the data source and the date of the last update.

In the MVP:

- Use a small Dataset you have the right to use, or clearly labeled sample data.
- Do not claim the existence of hundreds of partner integrations.
- Design the ingestion layer so that sources can be added later.

### 6.2 Product Availability, Stock, Sizes & Prices

The Backend ad mentions updating prices, stock, and sizes and verifying each product's availability before displaying it.

Important rules:

- Storing the price with the currency.
- Storing the last verification time.
- Distinguishing unavailable from unknown.
- Not displaying stale information as if it were Live.
- Verifying the product's validity before sending it to the feed, according to the source's capability.
- Logging partner synchronization errors.

Proposed fields:

- `price_amount`
- `currency_code`
- `availability_status`
- `last_checked_at`
- `source_updated_at`
- `variant_id`
- `size_label`

### 6.3 Ranking & Recommendation Engine

The ad mentions a ranking and recommendation engine built from written specifications.

The exact specifications are not published; therefore, propose a transparent Baseline for the MVP:

Ranking factors:

1. Availability in the user's market.
2. Suitability to the category or selected interests.
3. Recency of the price/stock verification.
4. Similarity of the product to saved or interacted-with products.
5. Diversity of categories and stores.
6. Reducing product repetition.

Do not claim that the system learns automatically if it is merely fixed rules. Start with understandable and measurable rules, then improve them.

An execution recommendation: place the ranking and filtering logic (availability, market, recency, diversity) in the database layer (RPC functions or Views in Postgres) instead of computing it in the Mobile app. This keeps the business logic in one testable place, reduces the data transferred to the device, and makes it easier to change the rules without releasing a new version of the app.

### 6.4 LLM Assistant

Possible responsibilities:

- Interpreting the user's request.
- Converting natural language into structured filters.
- Requesting clarification when information is missing.
- Formulating a comprehensible reply.
- Calling product search.

Controls:

- It does not invent product data.
- It does not confirm availability except from a reliable and fresh source.
- It does not display results outside the user's market without clarification.
- It complies with the fields and constraints present in the database.

A proposed pattern: the model returns structured filters (JSON) only, then the service actually executes the query against the database, and the user is shown what the database returned, not what the model "remembers." The model keys remain on the server (Edge Function) and not in the app.

### 6.5 Image Similarity

Possible technical components:

- Image upload/selection.
- Image preprocessing.
- Embedding model.
- Vector index.
- Similarity retrieval.
- Filters/reranking.
- Result quality monitoring.

This is a proposed architecture for understanding the feature and is not a confirmation of the technology that Serendy chose.

### 6.6 Supabase / PostgreSQL / RLS

The ad explicitly mentions Supabase and Postgres hosted in the European Union, with the data model, authentication, RLS, and storage.

Core responsibilities:

- Auth.
- Database.
- Storage.
- Row Level Security.
- APIs/Functions.
- Backups.
- Monitoring.
- Choosing a European hosting region for the project.

Proposed RLS policies (test them in practice with two different user accounts):

| Table | Read | Write |
|---|---|---|
| `merchants`, `products`, `product_images`, `product_variants`, `product_offers` | Public to logged-in users (or public according to the decision) | To the backend service only (service role) |
| `profiles`, `user_preferences`, `notification_preferences` | The record owner only | The record owner only |
| `saved_products` | The record owner only | Add/delete for the record owner only |
| `user_events` | No read from the client | Insert only with the user's own identifier (preferably via an RPC function) |
| `feedback` | The record owner only (or no read) | Insert with the user's own identifier |
| `push_tokens`, `user_seen_products` | The record owner only | The record owner only |
| `merchant_feed_runs`, `product_embeddings` | To the backend service only | To the backend service only |

### 6.7 Linking with the Backend Document (BB)

**BB Section 6 is the official linking contract between the app and the backend** (endpoint names, inputs and outputs, errors, versions). A quick mapping:

| Feature in MB | Its equivalent in BB |
|---|---|
| 5.1–5.3 Feed/Card/Detail | 6.2 (`get_feed_v1`, `get_product_v1`), 6.3 (card shape), 7.3 |
| 5.4 Search | 7.4 (`search_products_v1`) |
| 5.5 Voice | 7.6 (decision on-device or cloud) |
| 5.6 Assistant | 7.5 (`assistant-query`, JSON output only) |
| 5.7 Image similarity | 7.7 |
| 5.8 Saved items | 5.3 (`saved_products`), 6.2 |
| 5.9 Notifications | 7.8 |
| 5.10 Partner links | 6.2, 6.4 (`click_id` without a user identifier) |
| 5.11 Subscriptions | 7.9 |
| 5.13 / 10.1 Events | 6.4, 7.10 |
| 5.14 Identity and age | 3.4, 3.12, 7.1 |
| 6.1–6.3 Ingestion/availability/ranking | 7.2, 7.3 |
| 6.6 RLS | 5.1, 5.5, 10 |
| 11 Security | 3, 8, 10 |

**Binding linking rules for the app:** (1) A Publishable key and the user session only. (2) Refreshing the session after the upgrade. (3) An explicit `user_id` filter in queries on private tables. (4) Respecting `min_supported_app_version` and kill switches. (5) Every endpoint is versioned `*_v1`, and the backend adheres to additive changes only.

---

## 7. Proposed Data Model

This is a preliminary, editable structure and is not an official company Schema.

> **The detailed reference for the Schema is now BB Section 5, and in case of conflict BB prevails.** The most notable differences: `product_variants` are linked to `product_offers` (the market) rather than to `products`; `is_active` and `content_hash` were added to products; `freshness_ttl` for the partner; an `enum` type for availability; and the `user_seen_products`, `push_tokens`, `merchant_feed_runs`, and `app_config` tables.

### 7.1 Core Tables

#### `profiles`
- `id` (a reference to the auth identity `auth.users`)
- `created_at`
- `locale`
- `country_code`

> Do not duplicate the email in a private table; the auth identity already carries it.

#### `user_preferences`
- `user_id`
- `preferred_categories`
- `preferred_brands`
- `min_price`
- `max_price`
- `currency_code`
- `updated_at`

#### `merchants`
- `id`
- `name`
- `domain`
- `logo_url`
- `supported_countries`
- `supported_currencies`
- `feed_source`
- `feed_status`

#### `products`
- `id`
- `merchant_id`
- `external_product_id`
- `title`
- `description`
- `brand`
- `category`
- `canonical_url`

#### `product_offers`
(Price and availability are linked to a market and currency, so they were separated from the product identity)
- `id`
- `product_id`
- `country_code`
- `currency_code`
- `price_amount`
- `affiliate_url`
- `availability_status`
- `last_checked_at`
- `source_updated_at`

> A simplified alternative for the first version if the offering is for a single market: put `price_amount`, `currency_code`, `availability_status`, `last_checked_at`, `source_updated_at`, and `affiliate_url` directly in `products` with a `country_code` field.

#### `product_images`
- `id`
- `product_id`
- `image_url`
- `sort_order`
- `width`
- `height`

#### `product_variants`
- `id`
- `product_id`
- `variant_label`
- `size`
- `color`
- `availability_status`

#### `saved_products`
- `user_id`
- `product_id`
- `created_at`

#### `user_events`
- `id`
- `user_id`
- `product_id`
- `event_type`
- `session_id`
- `created_at`
- `metadata`

#### `feedback`
- `id`
- `user_id`
- `category`
- `message`
- `app_version`
- `created_at`

#### `notification_preferences`
- `user_id`
- `push_enabled`
- `categories`
- `updated_at`

#### `push_tokens` (missing in 1.1)
- `id`
- `user_id`
- `push_token`
- `platform`
- `last_seen_at`

#### `user_seen_products` (missing in 1.1)
(Required for criterion 5.1: not repeating products within a short session)
- `user_id`
- `product_id`
- `last_seen_at`
- `last_action` (seen / saved / passed)

#### `merchant_feed_runs` (missing in 1.1)
(Required for rule 6.2: logging partner synchronization errors)
- `id`
- `merchant_id`
- `started_at`
- `finished_at`
- `status`
- `items_seen`
- `items_failed`
- `error_summary`

#### `product_embeddings` (P3 only)
- `product_id`
- `image_id`
- `embedding`
- `model_version`

### 7.2 Core Relationships

```text
Merchant 1 ---- N Products
Product  1 ---- N ProductOffers
Product  1 ---- N ProductImages
Product  1 ---- N ProductVariants
User     1 ---- N SavedProducts
Product  1 ---- N SavedProducts
User     1 ---- N UserEvents
User     1 ---- 1 UserPreferences
```

### 7.3 Important Data Notes

- Do not store the price as text like "€49.99" only; store the value and the currency separately.
- Do not use the product name as a unique identifier.
- Retain the product identifier at the partner.
- Retain the source of each field and its update date when possible.
- A product may repeat between different stores; do not merge products automatically without clear rules.
- Make sizes and colors optional Variants and not mandatory columns for every product.
- The offering (price and availability) may differ from one country to another for the same product; do not assume a single global price.
- `availability_status` exists in both `product_offers` and `product_variants`; designate a single level as the source of truth (the Variant when sizes are available, and the Offer when they are not) so that they do not conflict.

---

## 8. Proposed MVP Scope

The goal is to build a version that can be shown and tested, not to rebuild the company's entire final system.

### P0 — The Basic Demoable Version

- A user identity (an anonymous session or an account), see 5.14.
- A product discovery feed.
- Product cards and images.
- A clear Swipe/Next.
- A product details page.
- Saving products.
- A link to the partner store.
- A unified demo catalogue.
- The price, currency, and store.
- Loading/Error/Empty states.
- Basic Analytics.
- Basic Crash reporting.

### P1 — Improving the Search and Usage Experience

- Text search.
- Basic filters.
- User preferences.
- Initial product ranking.
- Support for more than one Locale/Currency.
- In-app Feedback.
- Improving repetition and diversity in the feed.

### P2 — Advanced Announced Features

- Voice input.
- High-quality speech-to-text.
- LLM assistant.
- Push notifications.
- Real partner integrations.
- More regular availability and price updates.

### P3 — Advanced Expansion

- Image similarity search.
- Advanced Recommendation personalization.
- Web subscriptions.
- In-app purchases.
- Hundreds of product sources.
- An advanced Beta operations dashboard.

**Note:** The priority ordering here is a proposal for building the MVP, and is not an ordering that appeared in the Serendy ads.

### 8.1 What Should the Demo Prove?

The viewer should be able to:

1. Open the app and understand the idea quickly.
2. Browse a set of products smoothly.
3. Open a product's details.
4. Save a product and return to it.
5. Open the store link.
6. Use a simple text search.
7. See that the app measures the core interactions.

---

## 9. Performance and Quality

### 9.1 Fast Image Feed

Because the ad explicitly mentions a Swipe interface and fast image loading (and the application question specifically asks about keeping the app fast with large image feeds), this is an essential part and not a secondary optimization.

Execution recommendations:

- Use thumbnail images for the feed and larger images for the details.
- Prefetch the images of the next cards.
- Use appropriate caching.
- Set the image dimensions and aspect ratio before loading them to reduce Layout Shift.
- Do not reload the same images without reason.
- Use placeholders.
- Handle broken images.
- Avoid loading thousands of items at once.
- Use pagination or a cursor-based feed.
- Reduce unnecessary re-renders.
- Test on mid-range devices and a weak internet connection.

### 9.2 Preliminary Acceptance Criteria

| Area | MVP acceptance criterion |
|---|---|
| Feed | Moving between cards is smooth on the target devices |
| Images | No long empty space appears while the image loads |
| Network | Clear error and retry states appear |
| Data | The price, currency, and source are clear |
| Availability | A product is not described as available without reliable data |
| Navigation | The user's state is not lost when returning from the details |
| Saved | Saving and unsaving work consistently |
| Analytics | Core events are logged once and correctly |
| Crash | Crashes can be detected and linked to the app version |
| Localization | Prices or texts do not break when changing the language |

---

## 10. Analytics and KPIs

The two ads mention Analytics and goals (KPIs) for each role, but they do not specify the numbers. These are proposed indicators for the MVP.

### 10.1 Core Events

- `app_open`
- `onboarding_completed`
- `feed_impression`
- `product_view`
- `product_saved`
- `product_passed`
- `search_submitted`
- `voice_search_started`
- `merchant_outbound_clicked`
- `notification_opened`
- `feedback_submitted`
- `app_error`

Later events (P3, when subscriptions are activated): `subscription_started` and `purchase_completed`.

**A volume and cost note:** Logging `feed_impression` for every card into a Postgres table generates many rows quickly. Use a dedicated Analytics tool or send events in batches, and keep in Postgres only what the ranking needs (seen, saved, and passed). This way the source does not duplicate: analytics events in the analytics tool, and user state in the database.

### 10.2 Product Indicators

| KPI | Definition |
|---|---|
| Activation | The percentage of new users who performed a meaningful interaction |
| Discovery depth | The number of products viewed in the session |
| Save rate | The number of saves ÷ product impressions |
| Product detail rate | Opening the details ÷ product impressions |
| Outbound CTR | Store clicks ÷ product detail page views |
| D1 retention | The percentage of users who returned the next day |
| D7 retention | The percentage of users who returned after seven days |
| Search success | The percentage of searches that resulted in opening or saving a product |
| Image failure rate | The percentage of product image loading failures |
| Stale product rate | The percentage of products that exceeded the agreed data freshness threshold |

Do not set random target numbers before a Baseline exists. Collect data first, then set realistic goals.

---

## 11. Security, Privacy, and Operations

The Backend ad explicitly mentions security and GDPR including minors' data, backups, monitoring, and costs, and hosting in the European Union.

Checklist:

- Determining the personal data you collect and why.
- A data retention and deletion policy.
- Appropriate consents for notifications, the microphone, and analytics tracking.
- Testing RLS for every user-private table.
- Protecting service keys and not placing secrets in the Mobile app.
- Using HTTPS.
- Logging errors without unnecessarily storing texts or sensitive data.
- Establishing a mechanism for reporting a problem.
- Backups and restore testing.
- Monitoring the cost of images, LLM requests, and the database.
- Determining how to handle minors in accordance with legal requirements and the target markets.
- Providing account deletion from inside the app if account creation is available (required by the Apple store; verify the current condition).
- Preparing the privacy data required in the App Store and Google Play to match what the app actually collects.
- Disclosing commission links and ensuring the rights to use product images.
- Voice and the assistant send user data to external processors (the speech conversion service and the LLM provider): specify the provider, the processing region, the data processing agreement, and the retention period of the text, and do not send unnecessary personal data.
- Switzerland is outside the European Union and has an independent data protection law (nFADP) alongside GDPR; verify the applicability of each to Beta with a legal specialist.
- Request microphone permission on first use only, with an explanatory text that matches what actually happens for recording.
- Keys: the app carries the **Publishable key** (`sb_publishable_...`) only; neither `service_role` nor a Secret key in the bundle or the repo. The legacy `anon/service_role` keys are being deprecated, so build on the new ones from the start (BB 3.3).
- Conduct a security review before Beta with BB Section 10's list (22 items) within the announced "January–February 2027 review" phase.

---

## 12. A Practical Execution Plan for Rebuilding

> Each phase here has a corresponding Backend work and completion criterion in BB Section 11.

### Phase 0 — Fixing the Assumptions

- Determining the product category used in the demo.
- Collecting a Dataset that is permitted for use.
- Determining the Swipe behavior.
- Sketching the core screens.
- Writing the data model.
- Determining the demo markets and languages.

### Phase 1 — Core Feed

- Setting up Expo and React Native.
- Setting up navigation.
- Creating the product catalogue.
- Building the Product Card.
- Implementing the Feed and Swipe/Next.
- Adding image loading and caching.
- Setting up the user identity (see 5.14).
- Basic Crash reporting (it is P0 in Section 8, so it is not deferred to Phase 5).

### Phase 2 — Product Actions

- The details page.
- Saving the product.
- The Saved Items page.
- The partner link.
- Logging the core events.

### Phase 3 — Search & Localization

- Text search.
- The filters.
- Locale/Currency setup.
- User preferences.
- Improving the feed ranking (in the database).
- In-app Feedback (it is P1 in Section 8, so it is not deferred to Phase 5).

### Phase 4 — Smart Input

- Speech-to-text.
- A limited-scope LLM assistant.
- Converting requests into filters and queries.
- Verifying that product information is not invented.

### Phase 5 — Beta Readiness

- Configuring crash alerts and linking them to app versions (crash capture began in Phase 1).
- Reviewing the Feedback flow built in Phase 3.
- Push notifications.
- iOS and Android tests.
- Weak network testing.
- Privacy, permissions, and account deletion.
- Preparing trial builds.

### Phase 6 — Advanced Integrations

- Partner APIs/feeds.
- Updating stock and prices.
- Image similarity.
- More advanced recommendations.
- Web subscriptions and In-App Purchase.

---

## 13. Questions That Must Be Resolved Before Scaling the Project

1. Is Serendy dedicated to fashion or to discovering products from multiple categories?
2. Are there real partnerships and Affiliate Feeds currently?
3. Which markets should the products appear in?
4. What does each Swipe gesture mean in the original design?
5. What are the written specifications of the Ranking Engine?
6. Are the recommendations personal or general at the beginning?
7. What exactly should the LLM Assistant do?
8. Does Image Similarity depend on an image the user uploads, on a product within the feed, or on both?
9. What is the source of truth for the price, stock, and sizes?
10. What are the benefits of the paid subscription?
11. What languages are required in the first Beta?
12. What is the policy for handling minors and personal data?
13. Is the demo built in the languages of the announced markets (French/German/Dutch/English) or in a different language for the internal demo?
14. Where does the demo catalogue come from, and does the licensing of its images and data permit use?
15. What is the entry method in the first version (an anonymous session or an account), and how is the age group of minors handled? (Section 5.14)
16. Is the current Serendy related to a previous project of the same name that appeared in a published professional profile as a dating app in 2023, or is it a name coincidence? (Unconfirmed; see Section 15)
17. Backend questions (hosting region, partner image terms, LLM, STT, and Embeddings providers, the availability validity period for each partner, the retention policy...) are in BB Section 14.

---

## 14. Conclusion and Proposed Decision

**The best way to rebuild the idea as an MVP:**

Start with a small, reliable product catalogue, a fast visual feed, product details, saving, a store link, text search, and basic analytics.

After proving that the discovery experience is understandable, fast, and useful, add voice, the smart assistant, notifications, and more advanced recommendations. Then move on to image search, broad partner integrations, and subscriptions.

Do not start by building hundreds of store integrations or a complex recommendation system before proving that the user wants to return to the discovery feed itself.

**The essence of the proposed product:**

- Catalog: unified products from multiple sources.
- Discovery: a fast visual feed.
- Intent: text and voice search.
- Intelligence: ranking and smart assistance.
- Action: saving the product or navigating to the store.
- Retention: an ever-renewing experience with daily value.

---

## 15. Sources and Verification Status

The following sources were reviewed on December 17, 2026:

| Source | Status |
|---|---|
| [Mobile ad on Wellfound](https://wellfound.com/jobs/5245385-senior-mobile-engineer-react-native) | Re-opened in 1.2 and compared text-for-text: Table 2.1 and Section 2.4 match. |
| [Backend ad on Wellfound](https://wellfound.com/jobs/5245387-senior-mobile-engineer-react-native-clone) | Re-opened in 1.2 and compared text-for-text: Table 2.2 matches. Note: the end of the link contains `mobile-engineer-react-native-clone` but the page itself is the Senior Backend Engineer ad; the link is correct despite its misleading name. |
| [Ask HN thread: Who is hiring? (December 2026)](https://news.ycombinator.com/item?id=50716606) | The thread is real and published. A Serendy comment did not appear within the portion that was retrieved, so it is not relied upon as a source. (It was not rechecked in 1.2.) |
| [The official site serendy.ai](https://serendy.ai) | It could not be opened automatically (the site blocks automated access). It was not verified. (The attempt was not redone in 1.2.) |
| A professional profile of an independent developer on Malt (unofficial) | It mentions a project named Serendy in 2023 described as a dating app (React Native and Supabase). **No relation to the current company was verified**; it may be an earlier version or a name coincidence. It does not change the conclusions of this document, as they are based on the Backend ad (catalogues, Affiliate, stock, and sizes), but it calls for asking the founder. |
| The companion Backend document (BB) | The official and secondary Supabase sources used in the linking and security are detailed in BB Section 13, dated December 17, 2026. |

**The limits of this document:** These are proposed working specifications for rebuilding an MVP inspired by publicly published information. They do not represent a confirmation of the code, design, algorithms, partnerships, or the internal revenue model of the company Serendy.

---

## Appendix A: Review Log (from 1.0 to 1.1)

**Verified and matched against the source:**

- The Mobile features table (Section 2.1) and the Backend capabilities table (Section 2.2) match the two published ads.
- The classification of inferences and proposals remained sound: no inference was presented as a fact.

**Errors and gaps corrected:**

1. **Relying on a previous conversation:** The document referred to "the conversation" and "the previous analysis" as a source, so a reader who did not attend it would not understand it. It was replaced with a direct reference to the two ads.
2. **Unverified sources:** Section 15 asked the reader to verify themselves. Verification was done and the result was documented, including that the Backend link carries a misleading name and that the Serendy site does not allow automated access.
3. **A conflict in the data model:** Section 5.12 requires tying the price and availability to the market, but the tables stored a single price and currency for each product without a country. `product_offers` was added with a simplified alternative.
4. **A duplicate `users` table:** It was replaced with `profiles` linked to the auth identity.
5. **An ambiguous Outbound CTR definition:** The denominator was unified (product detail page views).
6. **Heading ordering:** The document used more than one main heading (H1); it was reset to a single heading with sections beneath it, and an index was added.

**Announced information in the two ads that was missing and was added:**

- Hosting in the European Union.
- The full timeline (Beta and the August launch and the November 2027 expansion) and the context of funding, build method, team structure, weekly rhythm, constraints, and application deadline (Section 2.4).
- That In-App Purchase is a fallback option to the web subscription, i.e., the web is the primary path.
- The six announced application questions.
- That the project is described by the company as a Stealth consumer app without specifying the category.

**Proposed additions (general recommendations, not contained in the two ads):**

- An RLS policies table for each table.
- Moving the ranking and filtering logic to the database, and the assistant pattern that returns structured filters only.
- Disclosing commission links and image rights, account deletion from inside the app, and the stores' privacy data.
- Two new questions in Section 13 (the demo language and the source of the demo catalogue).

## Appendix B: Review Log (from 1.1 to 1.2)

**Verified and matched against the source:**

- The two Wellfound ads were re-opened and compared text-for-text: Tables 2.1, 2.2, and 2.4 match, and the inferences are still classified as inferences.

**Gaps and contradictions corrected:**

1. **A duplicated Analytics events list in two forms:** 5.13 contained 14 events and 10.1 contained 12. The sole list is now in 10.1.
2. **A conflict between priorities and phases:** Crash reporting and Analytics are P0 but Crash was in Phase 5, and Feedback is P1 but it was in Phase 5. They were moved to Phases 1 and 3.
3. **The absence of an identity (Auth):** Saving and RLS need a `user_id` and its source was not specified. Section 5.14 was added plus an item in P0 and Phase 1.
4. **Missing tables:** `push_tokens` (for notifications), `user_seen_products` (for the non-repetition criterion), `merchant_feed_runs` (for logging synchronization errors), `product_embeddings` (P3). They were added along with RLS policies.
5. **Duplication of the availability status:** It was in both `product_offers` and `product_variants` without designating a source of truth; note 7.3 was added.
6. **The cost of logging `feed_impression` in Postgres:** A recommendation was added in 10.1.
7. **The privacy of voice, the assistant, and Switzerland:** Three items were added in Section 11.

**Announced information that was missing and was added:** Stock options over 4 years, the in-person meetup every 4 weeks, and that preparing partnerships may include the United States.

**Not verified in this review:** The Hacker News thread and the serendy.ai site. And any relation between the current Serendy and the dating app mentioned in the Malt profile (Section 15) remains unconfirmed.

## Appendix C: Review Log (from 1.2 to 1.3)

**Added to link the two documents:**

- A new companion document `Serendy_Backend_Blueprint_EN.md` (BB) and a reference to it in the header.
- Section 6.7: a table mapping each feature in MB to its section in BB, and binding linking rules for the app.
- A note in Section 7 that BB 5 is the reference for the Schema in case of conflict, with the most notable differences.
- References in Sections 12 and 13 and the sources.

**Corrected based on research:**

- Section 5.14: the anonymous session safeguards (it passes "logged-in" policies, CAPTCHA, cleanup, session refresh) and the verified digital consent age for France (15) and Belgium (13) while Switzerland remains unverified.
- Section 11: distinguishing between Publishable and Secret and the deprecation of the old keys, and tying the pre-Beta review to the BB list.

**Unchanged:** The core inference about the product, the tables in Sections 2.1 and 2.2, and the priority classification.

*End of the reference document.*
