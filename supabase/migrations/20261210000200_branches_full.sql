-- Several locations (établissements) per restaurant, decided by the owner on 2026-12-10.
-- The menu stays one cached page per restaurant: the diner's phone picks the location (?b=slug)
-- and applies that location's contact details, hours and dish changes. No extra database hit per view.

-- 1. A Google Maps link per location (the main location keeps using the restaurant's own fields).
alter table public.branches add column maps_url text check (maps_url is null or length(maps_url) <= 500);

-- 2. Stats per location: '' = main location (or unknown).
alter table public.daily_counters add column branch_slug text not null default '';
alter table public.daily_counters drop constraint daily_counters_pkey;
alter table public.daily_counters add primary key (restaurant_id, day, metric, dish_id, table_label, branch_slug);

drop function public.track_event(uuid, public.counter_metric, uuid, text);
create function public.track_event(
  p_restaurant uuid,
  p_metric public.counter_metric,
  p_dish uuid default null,
  p_table text default null,
  p_branch text default null
) returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  tz text;
  dish uuid := '00000000-0000-0000-0000-000000000000';
  tbl text := '';
  br text := '';
begin
  select r.timezone into tz from public.restaurants r
  where r.id = p_restaurant and r.published and r.status = 'active';
  if tz is null then
    return; -- unknown / not online: silently ignore
  end if;
  if p_dish is not null and exists (select 1 from public.dishes d where d.id = p_dish and d.restaurant_id = p_restaurant) then
    dish := p_dish;
  end if;
  if p_table is not null and p_table ~ '^[A-Za-z0-9_-]{1,24}$' then
    tbl := p_table;
  end if;
  if p_branch is not null and exists (select 1 from public.branches b where b.restaurant_id = p_restaurant and b.slug = p_branch and not b.is_main) then
    br := lower(p_branch);
  end if;
  insert into public.daily_counters as c (restaurant_id, day, metric, dish_id, table_label, branch_slug, count)
  values (p_restaurant, (now() at time zone tz)::date, p_metric, dish, tbl, br, 1)
  on conflict (restaurant_id, day, metric, dish_id, table_label, branch_slug)
  do update set count = c.count + 1;
end $$;
revoke execute on function public.track_event(uuid, public.counter_metric, uuid, text, text) from public;
grant execute on function public.track_event(uuid, public.counter_metric, uuid, text, text) to anon, authenticated, service_role;

-- 3. Table QR codes per location: "12" can exist at Cocody and at Marcory.
alter table public.table_codes drop constraint table_codes_restaurant_id_label_key;
create unique index table_codes_unique_label on public.table_codes
  (restaurant_id, coalesce(branch_id, '00000000-0000-0000-0000-000000000000'::uuid), label);

-- 4. Opening hours per location (null = main location, as before).
drop function public.set_opening_hours(uuid, jsonb);
create function public.set_opening_hours(p_restaurant uuid, p_slots jsonb, p_branch uuid default null)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.opening_hours where restaurant_id = p_restaurant and branch_id is not distinct from p_branch;
  insert into public.opening_hours (restaurant_id, branch_id, weekday, opens_at, closes_at)
  select p_restaurant, p_branch, (s ->> 'weekday')::smallint, (s ->> 'opens_at')::time, (s ->> 'closes_at')::time
  from jsonb_array_elements(p_slots) s;
end $$;
grant execute on function public.set_opening_hours(uuid, jsonb, uuid) to authenticated;
revoke execute on function public.set_opening_hours(uuid, jsonb, uuid) from public, anon;

-- 5. Locations in the public menu document (only when there are two or more):
--    contact details, own hours (empty = same as the main location) and dish changes.
create or replace function public.get_public_menu_branches(rid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'slug', b.slug::text, 'name', b.name, 'is_main', b.is_main,
    'address', b.address, 'phone', b.phone, 'whatsapp', b.whatsapp, 'maps_url', b.maps_url,
    'hours', coalesce((
      select jsonb_agg(jsonb_build_object('weekday', h.weekday, 'opens_at', to_char(h.opens_at, 'HH24:MI'), 'closes_at', to_char(h.closes_at, 'HH24:MI')) order by h.weekday, h.opens_at)
      from public.opening_hours h where h.branch_id = b.id
    ), '[]'::jsonb),
    'overrides', coalesce((
      select jsonb_agg(jsonb_build_object('dish_id', o.dish_id, 'price_fcfa', o.price_fcfa, 'available', o.available, 'hidden', o.hidden))
      from public.branch_dish_overrides o where o.branch_id = b.id
    ), '[]'::jsonb)
  ) order by b.is_main desc, b.position, b.created_at), '[]'::jsonb)
  from public.branches b where b.restaurant_id = rid having count(*) > 1;
$$;
revoke execute on function public.get_public_menu_branches(uuid) from public, anon, authenticated;

-- 6. A location's menu changes refresh the cached menu like any other edit.
create trigger branch_overrides_bump after insert or update or delete on public.branch_dish_overrides
  for each row execute function public.bump_menu_updated_at();
create trigger branches_bump after insert or update or delete on public.branches
  for each row execute function public.bump_menu_updated_at();
