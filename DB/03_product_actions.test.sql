-- pgTAP: التفاصيل والمحفوظات والأكشن ورابط الشريك (Backend Blueprint v1.1 — 6.2)
begin;
select no_plan();

insert into auth.users (id, is_anonymous) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', true),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', false);

insert into public.merchants (id, name, is_enabled) values
  ('11111111-1111-1111-1111-111111111111', 'ok', true),
  ('33333333-3333-3333-3333-333333333333', 'disabled', false);

-- ثابتة المعرّفات لسهولة القراءة
insert into public.products (id, merchant_id, external_product_id, title, brand, content_hash, is_active) values
  ('a0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'a', 'fresh',    'Brand', 'h', true),
  ('a0000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'b', 'stale',    'Brand', 'h', true),
  ('a0000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'c', 'unavail',  'Brand', 'h', true),
  ('a0000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'd', 'inactive', 'Brand', 'h', false),
  ('a0000000-0000-0000-0000-000000000005', '33333333-3333-3333-3333-333333333333', 'e', 'merchoff', 'Brand', 'h', true),
  ('a0000000-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'f', 'ch_only',  'Brand', 'h', true);

insert into public.product_offers (id, product_id, country_code, currency_code, price_amount, affiliate_url, availability_status, last_checked_at)
select ('b' || substr(p.id::text, 2))::uuid, p.id,
       case when p.title = 'ch_only' then 'CH' else 'FR' end, 'EUR', 49.99, 'https://partner/' || p.title,
       case when p.title = 'unavail' then 'unavailable' else 'available' end::public.availability_status,
       case when p.title = 'stale' then now() - interval '48 hours' else now() end
from public.products p;

insert into public.product_images (product_id, image_url, width, height, sort_order) values
  ('a0000000-0000-0000-0000-000000000001', 'https://img/second', 400, 400, 1),
  ('a0000000-0000-0000-0000-000000000001', 'https://img/first',  800, 600, 0);
insert into public.product_variants (offer_id, variant_label, size, color, availability_status) values
  ('b0000000-0000-0000-0000-000000000001', 'M / Black', 'M', 'Black', 'available'),
  ('b0000000-0000-0000-0000-000000000002', 'M / Black', 'M', 'Black', 'available');

-- ===== A: التفاصيل =====
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
set local role authenticated;

select is(public.get_product_v1('a0000000-0000-0000-0000-000000000001', 'fr') -> 'product' ->> 'title', 'fresh', 'التفاصيل: العنوان (والسوق غير حساس للحالة)');
select is(public.get_product_v1('a0000000-0000-0000-0000-000000000001', 'FR') -> 'images' -> 0 ->> 'url', 'https://img/first', 'الصور مرتبة بـsort_order');
select is(jsonb_typeof(public.get_product_v1('a0000000-0000-0000-0000-000000000001', 'FR') -> 'offer' -> 'price' -> 'amount'), 'string', 'السعر نص');
select is(public.get_product_v1('a0000000-0000-0000-0000-000000000001', 'FR') -> 'offer' -> 'availability' ->> 'status', 'available', 'متحقَّق = available');
select is(public.get_product_v1('a0000000-0000-0000-0000-000000000002', 'FR') -> 'offer' -> 'availability' ->> 'status', 'unknown', 'قديم = unknown وليس available (P4)');
select is(public.get_product_v1('a0000000-0000-0000-0000-000000000003', 'FR') -> 'offer' -> 'availability' ->> 'status', 'unavailable', 'غير متاح = unavailable');
select is(public.get_product_v1('a0000000-0000-0000-0000-000000000001', 'FR') -> 'variants' -> 0 ->> 'status', 'available', 'مقاس متحقق = available');
select is(public.get_product_v1('a0000000-0000-0000-0000-000000000002', 'FR') -> 'variants' -> 0 ->> 'status', 'unknown', 'مقاس عرض قديم = unknown');
select is(public.get_product_v1('a0000000-0000-0000-0000-000000000005', 'FR') -> 'offer' -> 'availability' ->> 'status', 'unavailable', 'تاجر معطّل = unavailable');
select is(public.get_product_v1('a0000000-0000-0000-0000-000000000005', 'FR') -> 'offer' -> 'merchant', 'null'::jsonb, 'تاجر معطّل لا يُكشف');
select throws_ok($$select public.get_product_v1('a0000000-0000-0000-0000-000000000004', 'FR')$$, 'P0002', 'PRODUCT_UNAVAILABLE', 'منتج معطّل غير محفوظ = PRODUCT_UNAVAILABLE');
select throws_ok($$select public.get_product_v1('a0000000-0000-0000-0000-000000000006', 'FR')$$, '22023', 'MARKET_UNSUPPORTED', 'لا عرض في السوق = MARKET_UNSUPPORTED');
select throws_ok($$select public.get_product_v1(gen_random_uuid(), 'FR')$$, 'P0002', 'PRODUCT_UNAVAILABLE', 'معرّف غير موجود');
select is((public.get_product_v1('a0000000-0000-0000-0000-000000000001', 'FR') ->> 'saved')::boolean, false, 'saved=false قبل الحفظ');

-- ===== A: الأكشن =====
select is(public.set_product_action_v1('a0000000-0000-0000-0000-000000000001', 'saved') ->> 'saved', 'true', 'حفظ');
select is((select last_action from public.user_seen_products where product_id = 'a0000000-0000-0000-0000-000000000001'), 'saved', 'seen.last_action = saved');
select is((public.get_product_v1('a0000000-0000-0000-0000-000000000001', 'FR') ->> 'saved')::boolean, true, 'saved=true في التفاصيل');
select is(public.set_product_action_v1('a0000000-0000-0000-0000-000000000001', 'passed') ->> 'saved', 'true', 'passed لا يلغي الحفظ');
select is((select last_action from public.user_seen_products where product_id = 'a0000000-0000-0000-0000-000000000001'), 'saved', 'saved لا يُنزَّل إلى passed');
select is(public.set_product_action_v1('a0000000-0000-0000-0000-000000000001', 'unsaved') ->> 'saved', 'false', 'إلغاء الحفظ');
select is((select count(*)::int from public.saved_products), 0, 'لا صف محفوظ بعد الإلغاء');
select is((select last_action from public.user_seen_products where product_id = 'a0000000-0000-0000-0000-000000000001'), 'seen', 'بعد الإلغاء seen');
select lives_ok($$select public.set_product_action_v1('a0000000-0000-0000-0000-000000000002', 'passed')$$, 'تجاوز منتج جديد');
select is((select last_action from public.user_seen_products where product_id = 'a0000000-0000-0000-0000-000000000002'), 'passed', 'last_action = passed');
select lives_ok($$select public.set_product_action_v1('a0000000-0000-0000-0000-000000000001', 'saved')$$, 'حفظ مجدداً (idempotent)');
select lives_ok($$select public.set_product_action_v1('a0000000-0000-0000-0000-000000000001', 'saved')$$, 'حفظ مكرر لا يفشل');
select is((select count(*)::int from public.saved_products), 1, 'صف واحد رغم التكرار');
select throws_ok($$select public.set_product_action_v1('a0000000-0000-0000-0000-000000000001', 'like')$$, '22023', 'INVALID_INPUT', 'أكشن غير معروف');
select throws_ok($$select public.set_product_action_v1('a0000000-0000-0000-0000-000000000004', 'saved')$$, 'P0002', 'PRODUCT_UNAVAILABLE', 'لا يُحفظ منتج معطّل');

-- ===== A: المحفوظات =====
select lives_ok($$select public.set_product_action_v1('a0000000-0000-0000-0000-000000000003', 'saved')$$, 'حفظ منتج غير متاح حالياً');
select is(jsonb_array_length(public.list_saved_v1('FR') -> 'items'), 2, 'قائمة المحفوظات: عنصران');
select is(public.list_saved_v1('FR') -> 'items' -> 0 ->> 'title', 'unavail', 'الأحدث أولاً');
select is(public.list_saved_v1('FR') -> 'items' -> 0 -> 'availability' ->> 'status', 'unavailable', 'حالة التوفر الحالية تظهر');
select is(public.list_saved_v1('FR', 1) ->> 'next_cursor' is null, false, 'limit=1 يعطي next_cursor');
select is(public.list_saved_v1('FR', 1, public.list_saved_v1('FR', 1) ->> 'next_cursor') -> 'items' -> 0 ->> 'title', 'fresh', 'الصفحة الثانية = العنصر التالي');
select is(public.list_saved_v1('FR', 1, public.list_saved_v1('FR', 1) ->> 'next_cursor') ->> 'next_cursor', null, 'نهاية القائمة بلا مؤشر');
select throws_ok($$select public.list_saved_v1('FR', 10, 'garbage')$$, '22023', 'INVALID_CURSOR', 'مؤشر تالف');

-- منتج محفوظ ثم عُطِّل: يبقى ظاهراً بحالة unavailable
reset role;
insert into public.saved_products (user_id, product_id) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a0000000-0000-0000-0000-000000000004');
insert into public.saved_products (user_id, product_id) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a0000000-0000-0000-0000-000000000002');
set local role authenticated;
select is((select e -> 'availability' ->> 'status' from jsonb_array_elements(public.list_saved_v1('FR') -> 'items') e
            where e ->> 'title' = 'inactive'), 'unavailable', 'المحفوظ المعطَّل يظهر unavailable ولا يختفي');
select is((select e -> 'availability' ->> 'status' from jsonb_array_elements(public.list_saved_v1('FR') -> 'items') e
            where e ->> 'title' = 'stale'), 'unknown', 'المحفوظ القديم = unknown');
select is((public.get_product_v1('a0000000-0000-0000-0000-000000000004', 'FR') -> 'offer' -> 'availability' ->> 'status'), 'unavailable', 'تفاصيل منتج محفوظ ومعطَّل متاحة بحالة unavailable');
select is((select count(*)::int from public.products where id = 'a0000000-0000-0000-0000-000000000004'), 1, 'سياسة products: المحفوظ المعطَّل مرئي لصاحبه');

-- ===== B: عزل =====
reset role;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
set local role authenticated;
select is(jsonb_array_length(public.list_saved_v1('FR') -> 'items'), 0, 'B لا يرى محفوظات A');
select is((select count(*)::int from public.products where id = 'a0000000-0000-0000-0000-000000000004'), 0, 'B لا يرى المنتج المعطَّل (ليس محفوظاً عنده)');
select throws_ok($$select public.get_product_v1('a0000000-0000-0000-0000-000000000004', 'FR')$$, 'P0002', 'PRODUCT_UNAVAILABLE', 'B: المنتج المعطَّل غير متاح');

-- ===== رابط الشريك =====
select is(public.get_outbound_link_v1('b0000000-0000-0000-0000-000000000001') ->> 'url', 'https://partner/fresh', 'رابط الشريك');
select is(jsonb_typeof(public.get_outbound_link_v1('b0000000-0000-0000-0000-000000000001') -> 'click_id'), 'string', 'click_id مُولَّد');
select isnt(public.get_outbound_link_v1('b0000000-0000-0000-0000-000000000001') ->> 'click_id',
            public.get_outbound_link_v1('b0000000-0000-0000-0000-000000000001') ->> 'click_id', 'click_id فريد لكل نقرة');
select is(public.get_outbound_link_v1('b0000000-0000-0000-0000-000000000002') -> 'availability' ->> 'status', 'unknown', 'الرابط يحمل حالة التوفر (قديم = unknown)');
select throws_ok($$select public.get_outbound_link_v1('b0000000-0000-0000-0000-000000000004')$$, 'P0002', 'PRODUCT_UNAVAILABLE', 'لا رابط لمنتج معطّل');
select throws_ok($$select public.get_outbound_link_v1('b0000000-0000-0000-0000-000000000005')$$, 'P0002', 'PRODUCT_UNAVAILABLE', 'لا رابط لتاجر معطّل');

-- ===== السقف =====
reset role;
insert into public.products (id, merchant_id, external_product_id, title, content_hash)
select gen_random_uuid(), '11111111-1111-1111-1111-111111111111', 'bulk' || g, 'bulk', 'h' from generate_series(1, 500) g;
insert into public.saved_products (user_id, product_id)
select 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', id from public.products where title = 'bulk';
set local role authenticated;
select throws_ok($$select public.set_product_action_v1('a0000000-0000-0000-0000-000000000001', 'saved')$$, '54000', 'RATE_LIMITED', 'سقف 500 محفوظ');
select lives_ok($$select public.set_product_action_v1('a0000000-0000-0000-0000-000000000001', 'passed')$$, 'السقف لا يمنع بقية الأكشن');

-- ===== anon =====
reset role;
set local role anon;
select throws_ok($$select public.get_product_v1('a0000000-0000-0000-0000-000000000001','FR')$$, '42501', null, 'anon: get_product_v1');
select throws_ok($$select public.list_saved_v1('FR')$$, '42501', null, 'anon: list_saved_v1');
select throws_ok($$select public.set_product_action_v1('a0000000-0000-0000-0000-000000000001','saved')$$, '42501', null, 'anon: set_product_action_v1');
select throws_ok($$select public.get_outbound_link_v1('b0000000-0000-0000-0000-000000000001')$$, '42501', null, 'anon: get_outbound_link_v1');

select * from finish();
rollback;
