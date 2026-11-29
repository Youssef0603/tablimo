-- Public, anonymous entry points. These are the ONLY things anon can call.

-- Whole public menu as one JSON document (one round-trip, cached at the edge by the app).
-- Returns null when the restaurant doesn't exist, is unpublished or suspended.
create or replace function public.get_public_menu(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  with r as (
    select r.*, p.features as plan_features
    from public.restaurants r
    join public.plans p on p.id = r.plan_id
    where r.slug = p_slug::extensions.citext and r.published and r.status = 'active'
  )
  select jsonb_build_object(
    'restaurant', jsonb_build_object(
      'id', r.id, 'slug', r.slug, 'name', r.name,
      'tagline_fr', r.tagline_fr, 'tagline_en', r.tagline_en, 'cuisine', r.cuisine,
      'logo_path', r.logo_path, 'cover_path', r.cover_path, 'accent_color', r.accent_color,
      'whatsapp', r.whatsapp, 'phone', r.phone, 'address', r.address, 'city', r.city,
      'maps_url', r.maps_url, 'latitude', r.latitude, 'longitude', r.longitude,
      'timezone', r.timezone, 'default_locale', r.default_locale,
      'menu_updated_at', r.menu_updated_at,
      'show_branding', not coalesce((r.plan_features ->> 'remove_branding')::boolean, false)
    ),
    'hours', coalesce((
      select jsonb_agg(jsonb_build_object('weekday', h.weekday, 'opens_at', to_char(h.opens_at, 'HH24:MI'), 'closes_at', to_char(h.closes_at, 'HH24:MI')) order by h.weekday, h.opens_at)
      from public.opening_hours h where h.restaurant_id = r.id and h.branch_id is null
    ), '[]'::jsonb),
    -- Specials from yesterday onwards: the client picks "today" in the restaurant's timezone,
    -- so a cached page stays correct across midnight.
    'specials', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'valid_on', s.valid_on, 'dish_id', s.dish_id,
        'title_fr', s.title_fr, 'title_en', s.title_en,
        'description_fr', s.description_fr, 'description_en', s.description_en,
        'price_fcfa', s.price_fcfa,
        'image_path', (select d.image_path from public.dishes d where d.id = s.dish_id)
      ) order by s.valid_on, s.position)
      from public.daily_specials s
      where s.restaurant_id = r.id and s.valid_on between current_date - 1 and current_date + 7
    ), '[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name_fr', c.name_fr, 'name_en', c.name_en,
        'description_fr', c.description_fr, 'description_en', c.description_en,
        'dishes', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', d.id, 'name_fr', d.name_fr, 'name_en', d.name_en,
            'description_fr', d.description_fr, 'description_en', d.description_en,
            'price_fcfa', d.price_fcfa, 'image_path', d.image_path, 'tags', d.tags,
            'available', d.available,
            'variants', coalesce((
              select jsonb_agg(jsonb_build_object('id', v.id, 'name_fr', v.name_fr, 'name_en', v.name_en, 'price_fcfa', v.price_fcfa) order by v.position, v.price_fcfa)
              from public.dish_variants v where v.dish_id = d.id
            ), '[]'::jsonb)
          ) order by d.position, d.created_at)
          from public.dishes d where d.category_id = c.id and d.visible
        ), '[]'::jsonb)
      ) order by c.position, c.created_at)
      from public.categories c
      where c.restaurant_id = r.id and c.visible
        and exists (select 1 from public.dishes d where d.category_id = c.id and d.visible)
    ), '[]'::jsonb)
  )
  from r;
$$;

-- All published slugs (for sitemap / static generation).
create or replace function public.list_public_slugs()
returns table (slug text, menu_updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.slug::text, r.menu_updated_at from public.restaurants r
  where r.published and r.status = 'active' order by r.menu_updated_at desc;
$$;

-- Lightweight analytics beacon: increments a daily counter, never stores per-view rows.
create or replace function public.track_event(
  p_restaurant uuid,
  p_metric public.counter_metric,
  p_dish uuid default null,
  p_table text default null
) returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  tz text;
  dish uuid := '00000000-0000-0000-0000-000000000000';
  tbl text := '';
begin
  select r.timezone into tz from public.restaurants r
  where r.id = p_restaurant and r.published and r.status = 'active';
  if tz is null then
    return; -- unknown / unpublished: silently ignore
  end if;
  if p_dish is not null and exists (select 1 from public.dishes d where d.id = p_dish and d.restaurant_id = p_restaurant) then
    dish := p_dish;
  end if;
  if p_table is not null and p_table ~ '^[A-Za-z0-9_-]{1,24}$' then
    tbl := p_table;
  end if;
  insert into public.daily_counters as c (restaurant_id, day, metric, dish_id, table_label, count)
  values (p_restaurant, (now() at time zone tz)::date, p_metric, dish, tbl, 1)
  on conflict (restaurant_id, day, metric, dish_id, table_label)
  do update set count = c.count + 1;
end $$;

-- Onboarding: create a restaurant; the caller becomes its owner (trigger), on the default plan (trigger).
create or replace function public.create_restaurant(p_name text, p_slug text)
returns public.restaurants language plpgsql volatile security definer set search_path = '' as $$
declare
  r public.restaurants;
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  insert into public.restaurants (name, slug) values (p_name, lower(p_slug)) returning * into r;
  if public.is_platform_admin() then
    -- Admins setting up a restaurant on behalf of an owner are not made owners automatically.
    insert into public.audit_log (actor_id, restaurant_id, action, details)
    values ((select auth.uid()), r.id, 'restaurant.create_on_behalf', jsonb_build_object('slug', r.slug));
  end if;
  return r;
end $$;
revoke execute on function public.create_restaurant(text, text) from public, anon;
grant execute on function public.create_restaurant(text, text) to authenticated, service_role;

revoke execute on function public.get_public_menu(text) from public;
revoke execute on function public.list_public_slugs() from public;
revoke execute on function public.track_event(uuid, public.counter_metric, uuid, text) from public;
grant execute on function public.get_public_menu(text) to anon, authenticated, service_role;
grant execute on function public.list_public_slugs() to anon, authenticated, service_role;
grant execute on function public.track_event(uuid, public.counter_metric, uuid, text) to anon, authenticated, service_role;
