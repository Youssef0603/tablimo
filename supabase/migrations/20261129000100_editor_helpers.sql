-- Editor helpers: plan limits enforced in the database, reorder and duplicate.

-- Plan limits (data-driven: plans.limits). Platform/service role bypass.
create or replace function public.plan_limit(rid uuid, key text)
returns integer language sql stable security definer set search_path = '' as $$
  select (p.limits ->> key)::int from public.restaurants r join public.plans p on p.id = r.plan_id where r.id = rid;
$$;

create or replace function public.enforce_dish_limits()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  lim int;
begin
  if public.is_privileged() then return new; end if;
  if tg_op = 'INSERT' then
    lim := public.plan_limit(new.restaurant_id, 'max_dishes');
    if lim is not null and (select count(*) from public.dishes d where d.restaurant_id = new.restaurant_id) >= lim then
      raise exception 'plan_limit:max_dishes:%', lim using errcode = 'P0001';
    end if;
  end if;
  if new.image_path is not null and (tg_op = 'INSERT' or old.image_path is null) then
    lim := public.plan_limit(new.restaurant_id, 'max_photos');
    if lim is not null and (select count(*) from public.dishes d where d.restaurant_id = new.restaurant_id and d.image_path is not null and d.id <> new.id) >= lim then
      raise exception 'plan_limit:max_photos:%', lim using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger dishes_limits before insert or update of image_path on public.dishes
  for each row execute function public.enforce_dish_limits();

create or replace function public.enforce_table_code_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare lim int;
begin
  if public.is_privileged() then return new; end if;
  lim := public.plan_limit(new.restaurant_id, 'max_table_codes');
  if lim is not null and (select count(*) from public.table_codes t where t.restaurant_id = new.restaurant_id) >= lim then
    raise exception 'plan_limit:max_table_codes:%', lim using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger table_codes_limit before insert on public.table_codes
  for each row execute function public.enforce_table_code_limit();

-- Reorder: positions follow the order of ids. SECURITY INVOKER, so RLS still applies.
create or replace function public.reorder_categories(p_restaurant uuid, p_ids uuid[])
returns void language sql security invoker set search_path = '' as $$
  update public.categories c set position = x.ord
  from unnest(p_ids) with ordinality as x(id, ord)
  where c.id = x.id and c.restaurant_id = p_restaurant;
$$;

create or replace function public.reorder_dishes(p_category uuid, p_ids uuid[])
returns void language sql security invoker set search_path = '' as $$
  update public.dishes d set position = x.ord
  from unnest(p_ids) with ordinality as x(id, ord)
  where d.id = x.id and d.category_id = p_category;
$$;

-- Duplicate a dish (with variants) right after the original. RLS applies.
create or replace function public.duplicate_dish(p_dish uuid)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  src public.dishes;
  new_id uuid;
begin
  select * into src from public.dishes where id = p_dish;
  if not found then raise exception 'not found' using errcode = 'P0002'; end if;
  update public.dishes set position = position + 1 where category_id = src.category_id and position > src.position;
  insert into public.dishes (restaurant_id, category_id, name_fr, name_en, description_fr, description_en, price_fcfa, tags, available, visible, position)
  values (src.restaurant_id, src.category_id, src.name_fr || ' (copie)', src.name_en, src.description_fr, src.description_en, src.price_fcfa, src.tags, src.available, src.visible, src.position + 1)
  returning id into new_id;
  insert into public.dish_variants (restaurant_id, dish_id, name_fr, name_en, price_fcfa, position)
  select restaurant_id, new_id, name_fr, name_en, price_fcfa, position from public.dish_variants where dish_id = p_dish;
  return new_id;
end $$;

-- Replace all variants of a dish atomically. RLS applies.
create or replace function public.set_dish_variants(p_dish uuid, p_variants jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  rid uuid;
begin
  select restaurant_id into rid from public.dishes where id = p_dish;
  if rid is null then raise exception 'not found' using errcode = 'P0002'; end if;
  delete from public.dish_variants where dish_id = p_dish;
  insert into public.dish_variants (restaurant_id, dish_id, name_fr, name_en, price_fcfa, position)
  select rid, p_dish, v ->> 'name_fr', nullif(v ->> 'name_en', ''), (v ->> 'price_fcfa')::int, (ord - 1)::int
  from jsonb_array_elements(p_variants) with ordinality as t(v, ord);
end $$;

-- Replace opening hours of a restaurant atomically. RLS applies (managers+).
create or replace function public.set_opening_hours(p_restaurant uuid, p_slots jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.opening_hours where restaurant_id = p_restaurant and branch_id is null;
  insert into public.opening_hours (restaurant_id, weekday, opens_at, closes_at)
  select p_restaurant, (s ->> 'weekday')::smallint, (s ->> 'opens_at')::time, (s ->> 'closes_at')::time
  from jsonb_array_elements(p_slots) s;
end $$;

grant execute on function public.reorder_categories(uuid, uuid[]), public.reorder_dishes(uuid, uuid[]),
  public.duplicate_dish(uuid), public.set_dish_variants(uuid, jsonb), public.set_opening_hours(uuid, jsonb) to authenticated;
revoke execute on function public.reorder_categories(uuid, uuid[]), public.reorder_dishes(uuid, uuid[]),
  public.duplicate_dish(uuid), public.set_dish_variants(uuid, jsonb), public.set_opening_hours(uuid, jsonb) from anon;
