-- =============================================================================
-- Serendy — Core schema (Backend Blueprint v1.1، الأقسام 5.1–5.4 و7.1 و7.3 و7.10)
-- القواعد التي يطبّقها هذا الملف:
--  1) كل كائن (جدول/View/دالة) يأخذ Grants صريحة في نفس الملف؛ لا اعتماد على الافتراضي
--     (سوبابيس لا تعرّض الكائنات الجديدة تلقائياً، وPUBLIC يملك EXECUTE على الدوال الجديدة).
--  2) RLS على كل جدول في public وprivate. جداول private بلا أي Grant للتطبيق.
--  3) العمّال (ingestion/webhooks) يتصلون بـSUPABASE_DB_URL مباشرة، لا عبر Data API (BB 5.1).
-- =============================================================================

create schema if not exists extensions;
create extension if not exists unaccent with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- أنواع
-- ---------------------------------------------------------------------------
create type public.availability_status as enum ('available', 'unavailable', 'unknown');

-- ---------------------------------------------------------------------------
-- الكتالوج (BB 5.2)
-- ---------------------------------------------------------------------------
create table public.merchants (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  domain                text,
  logo_url              text,
  supported_countries   char(2)[] not null default '{}',
  supported_currencies  char(3)[] not null default '{}',
  feed_source           text,
  feed_status           text not null default 'inactive'
                          check (feed_status in ('inactive','active','paused','failing')),
  freshness_ttl         interval not null default interval '24 hours',  -- مؤقت: يُضبط بعد القياس (P8)
  is_enabled            boolean not null default false,
  created_at            timestamptz not null default now()
);

create table public.products (
  id                   uuid primary key default gen_random_uuid(),
  merchant_id          uuid not null references public.merchants(id),
  external_product_id  text not null,
  title                text not null,
  description          text,
  brand                text,
  category             text,
  canonical_url        text,
  is_active            boolean not null default true,
  content_hash         text not null,
  search_vector        tsvector,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (merchant_id, external_product_id)
);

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

create table public.product_variants (
  id                   uuid primary key default gen_random_uuid(),
  offer_id             uuid not null references public.product_offers(id) on delete cascade,
  variant_label        text,
  size                 text,
  color                text,
  availability_status  public.availability_status not null default 'unknown'
);

-- البحث: unaccent ليست Immutable، فنغلّفها ونملأ العمود بـTrigger (BB 7.4). 'simple' إلى أن تُحسم لغات Beta.
create function private.immutable_unaccent(t text)
returns text language sql immutable parallel safe strict
set search_path = ''
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, t) $$;

create function private.products_set_search_vector()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  new.search_vector := to_tsvector('simple',
    private.immutable_unaccent(concat_ws(' ', new.title, new.brand, new.category)));
  return new;
end $$;

create trigger products_search_vector
  before insert or update of title, brand, category on public.products
  for each row execute function private.products_set_search_vector();

-- فهارس الكتالوج
create index products_merchant_active_idx on public.products (merchant_id) where is_active;
create index products_search_vector_idx   on public.products using gin (search_vector);
create index product_offers_market_idx    on public.product_offers (country_code, availability_status, last_checked_at desc);
create index product_images_product_idx   on public.product_images (product_id, sort_order);
create index product_variants_offer_idx   on public.product_variants (offer_id);

-- ---------------------------------------------------------------------------
-- المستخدم (BB 5.3 و5.4)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  locale       text,
  country_code char(2),
  age_bracket  text,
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

create table public.notification_preferences (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  push_enabled  boolean not null default false,
  categories    text[] not null default '{}',
  quiet_hours   jsonb,
  timezone      text,
  updated_at    timestamptz not null default now()
);

create table public.push_tokens (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  push_token    text not null,
  platform      text not null check (platform in ('ios','android')),
  last_seen_at  timestamptz not null default now(),
  unique (user_id, push_token)
);

create table public.saved_products (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id  uuid not null references public.products(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.user_seen_products (
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id    uuid not null references public.products(id) on delete cascade,
  last_seen_at  timestamptz not null default now(),
  last_action   text not null default 'seen' check (last_action in ('seen','saved','passed')),
  primary key (user_id, product_id)
);

-- لا كتابة مباشرة من العميل: المسار الوحيد ingest_events_v1 (قائمة بيضاء + حد دفعة)
create table public.user_events (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  uuid,
  event_type  text not null,
  session_id  uuid,
  created_at  timestamptz not null default now(),
  metadata    jsonb not null default '{}'
);

create table public.feedback (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category     text not null,
  message      text not null check (char_length(message) <= 4000),
  screen       text,
  app_version  text,
  created_at   timestamptz not null default now()
);

create table public.app_config (
  key    text primary key,
  value  jsonb not null
);

-- فهارس المفاتيح الأجنبية (Postgres لا ينشئها تلقائياً). أثبت الاختبار أن غيابها يجعل
-- حذف المجهولين أبطأ بعشرات المرات، وهذا مسار Cron التنظيف وحذف الحساب.
create index saved_products_product_idx      on public.saved_products (product_id);
create index user_seen_products_product_idx  on public.user_seen_products (product_id);
create index user_events_user_idx            on public.user_events (user_id, created_at);
create index feedback_user_idx               on public.feedback (user_id);

-- ---------------------------------------------------------------------------
-- جداول private (لا Grants للتطبيق إطلاقاً؛ يصل لها العمّال باتصال Postgres مباشر)
-- ---------------------------------------------------------------------------
create table private.merchant_feed_runs (
  id             uuid primary key default gen_random_uuid(),
  merchant_id    uuid not null references public.merchants(id),
  started_at     timestamptz not null default now(),
  finished_at    timestamptz,
  status         text not null default 'running'
                   check (status in ('running','succeeded','failed','rejected')),
  items_seen     int not null default 0,
  items_failed   int not null default 0,
  error_summary  text
);
create index merchant_feed_runs_merchant_idx on private.merchant_feed_runs (merchant_id, started_at desc);

create table private.feed_staging (
  run_id               uuid not null references private.merchant_feed_runs(id) on delete cascade,
  merchant_id          uuid not null,
  external_product_id  text not null,
  payload              jsonb not null,
  row_error            text
);
create index feed_staging_run_idx on private.feed_staging (run_id, external_product_id);

-- ---------------------------------------------------------------------------
-- الصلاحيات وسياسات RLS
-- ---------------------------------------------------------------------------
-- قالب الجدول: enable RLS ← revoke all ← grant الضروري ← سياسة لكل عملية.

-- (أ) الكتالوج: قراءة للمسجَّلين (بمن فيهم المجهولون)، كتابة للخدمة فقط
alter table public.merchants        enable row level security;
alter table public.products         enable row level security;
alter table public.product_offers   enable row level security;
alter table public.product_images   enable row level security;
alter table public.product_variants enable row level security;

revoke all on table public.merchants, public.products, public.product_offers,
                    public.product_images, public.product_variants
  from public, anon, authenticated;
grant select on table public.merchants, public.products, public.product_offers,
                      public.product_images, public.product_variants to authenticated;
grant select, insert, update, delete on table public.merchants, public.products,
      public.product_offers, public.product_images, public.product_variants to service_role;

create policy merchants_read on public.merchants        for select to authenticated using (is_enabled);
create policy products_read  on public.products         for select to authenticated using (is_active);
create policy offers_read    on public.product_offers   for select to authenticated using (true);
create policy images_read    on public.product_images   for select to authenticated using (true);
create policy variants_read  on public.product_variants for select to authenticated using (true);

-- (ب) بيانات المستخدم: صفّه فقط، والغلاف (select auth.uid()) للأداء [BB 3.5]
alter table public.profiles                 enable row level security;
alter table public.user_preferences         enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.push_tokens              enable row level security;
alter table public.saved_products           enable row level security;
alter table public.user_seen_products       enable row level security;
alter table public.feedback                 enable row level security;
alter table public.user_events              enable row level security;
alter table public.app_config               enable row level security;

revoke all on table public.profiles, public.user_preferences, public.notification_preferences,
                    public.push_tokens, public.saved_products, public.user_seen_products,
                    public.feedback, public.user_events, public.app_config
  from public, anon, authenticated;

-- profiles: يُنشأ بالـTrigger؛ لا إدراج/حذف من العميل (الحذف عبر delete-account)
grant select, update on public.profiles to authenticated;
create policy profiles_select on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy profiles_update on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

grant select, insert, update on public.user_preferences to authenticated;
create policy prefs_select on public.user_preferences for select to authenticated
  using ((select auth.uid()) = user_id);
create policy prefs_insert on public.user_preferences for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy prefs_update on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update on public.notification_preferences to authenticated;
create policy notifprefs_select on public.notification_preferences for select to authenticated
  using ((select auth.uid()) = user_id);
create policy notifprefs_insert on public.notification_preferences for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy notifprefs_update on public.notification_preferences for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.push_tokens to authenticated;
create policy push_select on public.push_tokens for select to authenticated
  using ((select auth.uid()) = user_id);
create policy push_insert on public.push_tokens for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy push_update on public.push_tokens for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy push_delete on public.push_tokens for delete to authenticated
  using ((select auth.uid()) = user_id);

grant select, insert, delete on public.saved_products to authenticated;
create policy saved_select on public.saved_products for select to authenticated
  using ((select auth.uid()) = user_id);
create policy saved_insert on public.saved_products for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy saved_delete on public.saved_products for delete to authenticated
  using ((select auth.uid()) = user_id);

-- UPDATE يحتاج سياسة SELECT أيضاً وإلا لا يُعدَّل شيء بصمت
grant select, insert, update on public.user_seen_products to authenticated;
create policy seen_select on public.user_seen_products for select to authenticated
  using ((select auth.uid()) = user_id);
create policy seen_insert on public.user_seen_products for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy seen_update on public.user_seen_products for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert on public.feedback to authenticated;
create policy feedback_select on public.feedback for select to authenticated
  using ((select auth.uid()) = user_id);
create policy feedback_insert on public.feedback for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- user_events: RLS مفعّلة ولا سياسة ولا Grant للعميل عمداً (المسار: ingest_events_v1)

grant select on public.app_config to authenticated;
create policy app_config_read on public.app_config for select to authenticated using (true);
grant select, insert, update, delete on public.app_config to service_role;

-- (ج) private: RLS دفاع إضافي، وبلا Grants لأي دور من أدوار الـAPI
alter table private.merchant_feed_runs enable row level security;
alter table private.feed_staging       enable row level security;
revoke all on table private.merchant_feed_runs, private.feed_staging from public, anon, authenticated;

insert into public.app_config (key, value) values
  ('min_supported_app_version', '"0.0.0"'),
  ('feature_flags', '{"assistant": false, "voice": false, "image_search": false}');

-- ---------------------------------------------------------------------------
-- الهوية: إنشاء الصفوف الافتراضية + التمييز بين المجهول والدائم
-- ---------------------------------------------------------------------------
-- Trigger على auth.users: لو فشل فشل تسجيل الدخول المجهول نفسه، فهو بسيط عمداً.
create function private.handle_new_user()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id)                 values (new.id) on conflict do nothing;
  insert into public.user_preferences (user_id)    values (new.id) on conflict do nothing;
  insert into public.notification_preferences (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- تقرأ الحالة من auth.users لا من claim في JWT، فلا تفشل بعد الترقية قبل تجديد الجلسة.
-- مستخدم غير معروف يُعامل كمجهول (فشل مغلق).
create function private.is_permanent_user()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select coalesce(
    (select not u.is_anonymous from auth.users u where u.id = (select auth.uid())),
    false)
$$;
-- سياسات RLS تحتاج EXECUTE للدور الذي يقرأ الجدول (جرّبنا سحبه فانكسرت السياسة).
-- الأمان هنا من غياب USAGE على schema private: لا يستطيع أحد استدعاءها بالاسم، ولا هي معرَّضة للـAPI.
revoke all on function private.is_permanent_user() from public, anon;
grant execute on function private.is_permanent_user() to authenticated;

-- ---------------------------------------------------------------------------
-- Feed v0 (BB 7.3): ترتيب مستقر داخل الجلسة، بمؤشر keyset على (hash, product_id)
-- ---------------------------------------------------------------------------
create view public.feed_candidates with (security_invoker = true) as
select p.id as product_id, o.id as offer_id, p.merchant_id, p.category, p.brand,
       o.country_code, o.currency_code, o.price_amount, o.last_checked_at
from public.products p
join public.product_offers o on o.product_id = p.id
join public.merchants m on m.id = p.merchant_id
where p.is_active and m.is_enabled
  and o.availability_status = 'available'
  and o.last_checked_at > now() - m.freshness_ttl;

revoke all on public.feed_candidates from public, anon, authenticated;
grant select on public.feed_candidates to authenticated;

-- الأهلية (توفر/حداثة/سوق) فلتر، والترتيب = md5(feed_session_id || product_id)؛
-- فلا يتأثر بتغيّر last_checked_at أثناء الجلسة، ولا يتكرر منتج ولا يُفقد بين صفحتين.
create function public.get_feed_v1(
  p_country          text,
  p_limit            int  default 20,
  p_cursor           text default null,
  p_feed_session_id  uuid default null
)
returns jsonb
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_uid     uuid := (select auth.uid());
  v_session uuid := coalesce(p_feed_session_id, gen_random_uuid());
  v_limit   int  := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_ck      text;
  v_cid     uuid;
  v_items   jsonb;
  v_n       int;
  v_lk      text;
  v_lid     uuid;
  v_next    text;
begin
  if v_uid is null then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  if p_cursor is not null then
    begin
      v_ck  := split_part(convert_from(decode(p_cursor, 'base64'), 'utf8'), '|', 1);
      v_cid := split_part(convert_from(decode(p_cursor, 'base64'), 'utf8'), '|', 2)::uuid;
    exception when others then
      raise exception 'INVALID_CURSOR' using errcode = '22023';
    end;
  end if;

  with base as (
    select c.product_id, c.offer_id, c.merchant_id, c.price_amount, c.currency_code,
           c.last_checked_at,
           (md5(v_session::text || c.product_id::text) collate "C") as k,
           row_number() over (order by (md5(v_session::text || c.product_id::text) collate "C"), c.product_id) as rn
    from public.feed_candidates c
    where c.country_code = upper(p_country)
      and not exists (select 1 from public.user_seen_products s
                      where s.user_id = v_uid and s.product_id = c.product_id)
      and (v_ck is null
           or ((md5(v_session::text || c.product_id::text) collate "C"), c.product_id)
              > (v_ck collate "C", v_cid))
    order by k, c.product_id
    limit v_limit + 1   -- صف زائد فقط لمعرفة وجود صفحة تالية
  ), page as (
    select b.*, p.title, p.brand, m.name as merchant_name,
           img.image_url, img.width, img.height,
           exists (select 1 from public.saved_products sp
                   where sp.user_id = v_uid and sp.product_id = b.product_id) as saved
    from base b
    join public.products  p on p.id = b.product_id
    join public.merchants m on m.id = b.merchant_id
    left join lateral (
      select i.image_url, i.width, i.height
      from public.product_images i
      where i.product_id = b.product_id
      order by i.sort_order limit 1) img on true
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'product_id', product_id,
           'offer_id',   offer_id,
           'title',      title,
           'brand',      brand,
           'image',      case when image_url is null then null
                         else jsonb_build_object('url', image_url, 'width', width, 'height', height) end,
           'price',      jsonb_build_object('amount', price_amount::text, 'currency', currency_code),
           'merchant',   jsonb_build_object('id', merchant_id, 'name', merchant_name),
           'availability', jsonb_build_object('status', 'available', 'checked_at', last_checked_at),
           'saved',      saved) order by k, product_id) filter (where rn <= v_limit), '[]'::jsonb),
         count(*),
         (array_agg(k order by rn) filter (where rn = v_limit))[1],
         (array_agg(product_id order by rn) filter (where rn = v_limit))[1]
    into v_items, v_n, v_lk, v_lid
  from page;

  if v_n > v_limit then
    v_next := replace(encode(convert_to(v_lk || '|' || v_lid::text, 'utf8'), 'base64'), E'\n', '');
  end if;

  return jsonb_build_object('items', v_items, 'next_cursor', v_next, 'feed_session_id', v_session);
end $$;

revoke all on function public.get_feed_v1(text, int, text, uuid) from public, anon;
grant execute on function public.get_feed_v1(text, int, text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- استقبال الأحداث (BB 7.10): SECURITY DEFINER عمداً لأن العميل بلا INSERT على الجدول.
-- ضوابطه: التحقق من auth.uid()، search_path ثابت، لا تنفيذ لـanon، user_id لا يأتي من المدخلات.
-- ---------------------------------------------------------------------------
create function public.ingest_events_v1(p_events jsonb)
returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_n   int;
begin
  if v_uid is null then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;
  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    raise exception 'INVALID_INPUT' using errcode = '22023';
  end if;
  if jsonb_array_length(p_events) > 50 then
    raise exception 'BATCH_TOO_LARGE' using errcode = '22023';
  end if;

  insert into public.user_events (user_id, product_id, event_type, session_id, metadata)
  select v_uid,
         nullif(e ->> 'product_id', '')::uuid,
         e ->> 'event_type',
         nullif(e ->> 'session_id', '')::uuid,
         coalesce(e -> 'metadata', '{}'::jsonb)
  from jsonb_array_elements(p_events) e
  where e ->> 'event_type' = any (array[
          'app_open','onboarding_completed','feed_impression','product_view',
          'product_saved','product_passed','search_submitted','voice_search_started',
          'merchant_outbound_clicked','notification_opened','feedback_submitted',
          'app_error','subscription_started','purchase_completed'])
    and pg_column_size(coalesce(e -> 'metadata', '{}'::jsonb)) <= 2048;

  get diagnostics v_n = row_count;
  return v_n;
end $$;

revoke all on function public.ingest_events_v1(jsonb) from public, anon;
grant execute on function public.ingest_events_v1(jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- حارس نهائي: تفشل الـMigration إن بقي جدول بلا RLS في أي Schema نملكه
-- ---------------------------------------------------------------------------
do $$
declare n int;
begin
  select count(*) into n from pg_tables
  where schemaname in ('public', 'private') and not rowsecurity;
  if n > 0 then
    raise exception 'Migration aborted: % table(s) without RLS', n;
  end if;
end $$;
