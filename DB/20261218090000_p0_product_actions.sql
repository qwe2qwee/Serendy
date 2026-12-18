-- =============================================================================
-- Serendy — P0: التفاصيل، المحفوظات، الأكشن، رابط الشريك (Backend Blueprint v1.1، 6.2 و6.7)
-- مبدأ الطبقة: كل ما يحتاجه التطبيق RPC واحد بشكل JSON ثابت (DTO)؛ تعقيد المصادر المتعددة
-- (توحيد الصيغ، التوفر، الحداثة، السوق) يبقى هنا في القاعدة ولا يصل للواجهة.
-- كل الدوال SECURITY INVOKER: تعمل بهوية المستخدم فتسري RLS كما هي.
-- قاعدة التوفر (P4): 'available' فقط إن كان المنتج فعّالاً والتاجر مفعّلاً والعرض متحققاً
-- منه ضمن freshness_ttl؛ العرض المتحقَّق قديماً = 'unknown'؛ المعطّل/غير المتاح = 'unavailable'.
-- =============================================================================

-- المنتج المحفوظ يبقى مرئياً لصاحبه بعد تعطيله، ليظهر "لم يعد متاحاً" بدل أن يختفي بصمت (MB 5.8).
-- ملاحظة: feed_candidates يفلتر is_active صراحةً فلا يتأثر الموجز.
drop policy products_read on public.products;
create policy products_read on public.products
  for select to authenticated
  using (
    is_active
    or exists (select 1 from public.saved_products sp
               where sp.product_id = products.id and sp.user_id = (select auth.uid()))
  );

-- ---------------------------------------------------------------------------
-- تفاصيل المنتج
-- ---------------------------------------------------------------------------
create function public.get_product_v1(p_product_id uuid, p_country text)
returns jsonb
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_uid     uuid := (select auth.uid());
  v_country text := upper(p_country);
  v_result  jsonb;
begin
  if v_uid is null then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  with base as (
    select p.id as pid, p.title, p.brand, p.description, p.category,
           o.id as oid, o.price_amount, o.currency_code, o.last_checked_at,
           m.id as mid, m.name as mname, m.logo_url,
           case
             when p.is_active and m.is_enabled and o.availability_status = 'available'
                  and o.last_checked_at > now() - m.freshness_ttl then 'available'
             when not p.is_active or m.id is null or o.availability_status = 'unavailable' then 'unavailable'
             else 'unknown'
           end as eff
    from public.products p
    join public.product_offers o on o.product_id = p.id and o.country_code = v_country
    left join public.merchants m on m.id = p.merchant_id
    where p.id = p_product_id
  )
  select jsonb_build_object(
    'product', jsonb_build_object('id', b.pid, 'title', b.title, 'brand', b.brand,
                                  'description', b.description, 'category', b.category),
    'images', coalesce((select jsonb_agg(jsonb_build_object('url', i.image_url, 'width', i.width, 'height', i.height)
                                         order by i.sort_order)
                        from public.product_images i where i.product_id = b.pid), '[]'::jsonb),
    'offer', jsonb_build_object(
      'offer_id', b.oid,
      'price', jsonb_build_object('amount', b.price_amount::text, 'currency', b.currency_code),
      'availability', jsonb_build_object('status', b.eff, 'checked_at', b.last_checked_at),
      'merchant', case when b.mid is null then null
                  else jsonb_build_object('id', b.mid, 'name', b.mname, 'logo_url', b.logo_url) end),
    'variants', coalesce((select jsonb_agg(jsonb_build_object(
                    'id', v.id, 'label', v.variant_label, 'size', v.size, 'color', v.color,
                    'status', case when b.eff = 'available' then v.availability_status::text else 'unknown' end)
                  order by v.size, v.color)
                  from public.product_variants v where v.offer_id = b.oid), '[]'::jsonb),
    'saved', exists (select 1 from public.saved_products sp
                     where sp.user_id = v_uid and sp.product_id = b.pid))
  into v_result
  from base b;

  if v_result is null then
    if exists (select 1 from public.products where id = p_product_id) then
      raise exception 'MARKET_UNSUPPORTED' using errcode = '22023';
    end if;
    raise exception 'PRODUCT_UNAVAILABLE' using errcode = 'P0002';
  end if;
  return v_result;
end $$;

revoke all on function public.get_product_v1(uuid, text) from public, anon;
grant execute on function public.get_product_v1(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- المحفوظات (الأحدث أولاً، keyset على (created_at, product_id)، حالة توفر حالية)
-- ---------------------------------------------------------------------------
create function public.list_saved_v1(p_country text, p_limit int default 20, p_cursor text default null)
returns jsonb
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_uid     uuid := (select auth.uid());
  v_country text := upper(p_country);
  v_limit   int  := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_ts      timestamptz;
  v_pid     uuid;
  v_items   jsonb;
  v_n       int;
  v_lts     timestamptz;
  v_lpid    uuid;
  v_next    text;
begin
  if v_uid is null then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  if p_cursor is not null then
    begin
      v_ts  := split_part(convert_from(decode(p_cursor, 'base64'), 'utf8'), '|', 1)::timestamptz;
      v_pid := split_part(convert_from(decode(p_cursor, 'base64'), 'utf8'), '|', 2)::uuid;
    exception when others then
      raise exception 'INVALID_CURSOR' using errcode = '22023';
    end;
  end if;

  with page as (
    select sp.product_id, sp.created_at, p.title, p.brand,
           o.id as oid, o.price_amount, o.currency_code, o.last_checked_at,
           m.id as mid, m.name as mname,
           case
             when p.is_active and m.is_enabled and o.availability_status = 'available'
                  and o.last_checked_at > now() - m.freshness_ttl then 'available'
             when o.id is null or not p.is_active or m.id is null or o.availability_status = 'unavailable' then 'unavailable'
             else 'unknown'
           end as eff,
           img.image_url, img.width, img.height,
           row_number() over (order by sp.created_at desc, sp.product_id desc) as rn
    from public.saved_products sp
    join public.products p on p.id = sp.product_id
    left join public.product_offers o on o.product_id = p.id and o.country_code = v_country
    left join public.merchants m on m.id = p.merchant_id
    left join lateral (
      select i.image_url, i.width, i.height from public.product_images i
      where i.product_id = p.id order by i.sort_order limit 1) img on true
    where sp.user_id = v_uid
      and (v_ts is null or (sp.created_at, sp.product_id) < (v_ts, v_pid))
    order by sp.created_at desc, sp.product_id desc
    limit v_limit + 1   -- صف زائد فقط لمعرفة وجود صفحة تالية
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'product_id', product_id,
           'offer_id',   oid,
           'title',      title,
           'brand',      brand,
           'image',      case when image_url is null then null
                         else jsonb_build_object('url', image_url, 'width', width, 'height', height) end,
           'price',      case when oid is null then null
                         else jsonb_build_object('amount', price_amount::text, 'currency', currency_code) end,
           'merchant',   case when mid is null then null else jsonb_build_object('id', mid, 'name', mname) end,
           'availability', jsonb_build_object('status', eff, 'checked_at', last_checked_at),
           'saved',      true) order by created_at desc, product_id desc) filter (where rn <= v_limit), '[]'::jsonb),
         count(*),
         (array_agg(created_at order by rn) filter (where rn = v_limit))[1],
         (array_agg(product_id order by rn) filter (where rn = v_limit))[1]
    into v_items, v_n, v_lts, v_lpid
  from page;

  if v_n > v_limit then
    v_next := replace(encode(convert_to(v_lts::text || '|' || v_lpid::text, 'utf8'), 'base64'), E'\n', '');
  end if;
  return jsonb_build_object('items', v_items, 'next_cursor', v_next);
end $$;

revoke all on function public.list_saved_v1(text, int, text) from public, anon;
grant execute on function public.list_saved_v1(text, int, text) to authenticated;

-- ---------------------------------------------------------------------------
-- أكشن واحد ذرّي: seen / passed / saved / unsaved
-- يُبقي saved_products وuser_seen_products متسقين (كان سيتطلب كتابتين من التطبيق).
-- لا يُنزَّل 'saved' إلى seen/passed ما دام المنتج محفوظاً.
-- ---------------------------------------------------------------------------
create function public.set_product_action_v1(p_product_id uuid, p_action text)
returns jsonb
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_uid   uuid := (select auth.uid());
  v_saved boolean;
begin
  if v_uid is null then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;
  if p_action is null or p_action not in ('seen', 'passed', 'saved', 'unsaved') then
    raise exception 'INVALID_INPUT' using errcode = '22023';
  end if;

  if p_action = 'unsaved' then
    delete from public.saved_products where user_id = v_uid and product_id = p_product_id;
    update public.user_seen_products set last_action = 'seen'
      where user_id = v_uid and product_id = p_product_id and last_action = 'saved';
    return jsonb_build_object('action', p_action, 'saved', false);
  end if;

  if not exists (select 1 from public.products where id = p_product_id and is_active) then
    raise exception 'PRODUCT_UNAVAILABLE' using errcode = 'P0002';
  end if;

  if p_action = 'saved' then
    -- سقف يمنع تضخيم الجدول من جلسة مجهولة (MB 5.14)
    if not exists (select 1 from public.saved_products where user_id = v_uid and product_id = p_product_id)
       and (select count(*) from public.saved_products where user_id = v_uid) >= 500 then
      raise exception 'RATE_LIMITED' using errcode = '54000';
    end if;
    insert into public.saved_products (user_id, product_id) values (v_uid, p_product_id)
      on conflict do nothing;
  end if;

  insert into public.user_seen_products as s (user_id, product_id, last_action)
    values (v_uid, p_product_id, case when p_action = 'saved' then 'saved' else p_action end)
  on conflict (user_id, product_id) do update
    set last_seen_at = now(),
        last_action  = case when s.last_action = 'saved' and excluded.last_action in ('seen', 'passed')
                            then 'saved' else excluded.last_action end;

  select exists (select 1 from public.saved_products
                 where user_id = v_uid and product_id = p_product_id) into v_saved;
  return jsonb_build_object('action', p_action, 'saved', v_saved);
end $$;

revoke all on function public.set_product_action_v1(uuid, text) from public, anon;
grant execute on function public.set_product_action_v1(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- رابط الشريك: لا يُرسَل affiliate_url في بطاقات الموجز، بل يُطلب عند النقر فقط
-- ---------------------------------------------------------------------------
create function public.get_outbound_link_v1(p_offer_id uuid)
returns jsonb
language plpgsql security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_row record;
begin
  if v_uid is null then
    raise exception 'NOT_ALLOWED' using errcode = '42501';
  end if;

  select o.affiliate_url, o.last_checked_at,
         case
           when o.availability_status = 'available' and o.last_checked_at > now() - m.freshness_ttl then 'available'
           when o.availability_status = 'unavailable' then 'unavailable'
           else 'unknown'
         end as eff
    into v_row
  from public.product_offers o
  join public.products  p on p.id = o.product_id and p.is_active
  join public.merchants m on m.id = p.merchant_id and m.is_enabled
  where o.id = p_offer_id;

  if not found then
    raise exception 'PRODUCT_UNAVAILABLE' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'url', v_row.affiliate_url,
    'click_id', gen_random_uuid(),
    'availability', jsonb_build_object('status', v_row.eff, 'checked_at', v_row.last_checked_at));
end $$;

revoke all on function public.get_outbound_link_v1(uuid) from public, anon;
grant execute on function public.get_outbound_link_v1(uuid) to authenticated;
