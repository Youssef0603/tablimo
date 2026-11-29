-- Arabic as a third language (menus are trilingual: FR, EN, AR; dashboard FR/AR).
alter table public.restaurants add column tagline_ar text;
alter table public.categories add column name_ar text, add column description_ar text;
alter table public.dishes add column name_ar text,
  add column description_ar text check (length(description_ar) <= 400);
alter table public.dish_variants add column name_ar text;
alter table public.daily_specials add column title_ar text, add column description_ar text;

alter table public.restaurants drop constraint restaurants_default_locale_check;
alter table public.restaurants add constraint restaurants_default_locale_check check (default_locale in ('fr', 'en', 'ar'));

-- Variants are replaced atomically by the editor: now with Arabic names too.
create or replace function public.set_dish_variants(p_dish uuid, p_variants jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  rid uuid;
begin
  select restaurant_id into rid from public.dishes where id = p_dish;
  if rid is null then raise exception 'not found' using errcode = 'P0002'; end if;
  delete from public.dish_variants where dish_id = p_dish;
  insert into public.dish_variants (restaurant_id, dish_id, name_fr, name_en, name_ar, price_fcfa, position)
  select rid, p_dish, v ->> 'name_fr', nullif(v ->> 'name_en', ''), nullif(v ->> 'name_ar', ''), (v ->> 'price_fcfa')::int, (ord - 1)::int
  from jsonb_array_elements(p_variants) with ordinality as t(v, ord);
end $$;

-- Duplicating a dish keeps its Arabic translation.
create or replace function public.duplicate_dish(p_dish uuid)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  src public.dishes;
  new_id uuid;
begin
  select * into src from public.dishes where id = p_dish;
  if not found then raise exception 'not found' using errcode = 'P0002'; end if;
  update public.dishes set position = position + 1 where category_id = src.category_id and position > src.position;
  insert into public.dishes (restaurant_id, category_id, name_fr, name_en, name_ar, description_fr, description_en, description_ar, price_fcfa, tags, available, visible, position)
  values (src.restaurant_id, src.category_id, src.name_fr || ' (copie)', src.name_en, src.name_ar, src.description_fr, src.description_en, src.description_ar, src.price_fcfa, src.tags, src.available, src.visible, src.position + 1)
  returning id into new_id;
  insert into public.dish_variants (restaurant_id, dish_id, name_fr, name_en, name_ar, price_fcfa, position)
  select restaurant_id, new_id, name_fr, name_en, name_ar, price_fcfa, position from public.dish_variants where dish_id = p_dish;
  return new_id;
end $$;

create or replace function public.get_public_menu(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  with r as (
    select r.*, p.features as plan_features
    from public.restaurants r
    join public.plans p on p.id = r.plan_id
    where r.slug = p_slug::extensions.citext and r.published and r.status = 'active'
      and public.has_active_subscription(r.id)
  )
  select jsonb_build_object(
    'restaurant', jsonb_build_object(
      'id', r.id, 'slug', r.slug, 'name', r.name,
      'tagline_fr', r.tagline_fr, 'tagline_en', r.tagline_en, 'tagline_ar', r.tagline_ar, 'cuisine', r.cuisine,
      'logo_path', r.logo_path, 'cover_path', r.cover_path, 'accent_color', r.accent_color,
      'whatsapp', r.whatsapp, 'phone', r.phone, 'address', r.address, 'city', r.city,
      'maps_url', r.maps_url, 'latitude', r.latitude, 'longitude', r.longitude,
      'timezone', r.timezone, 'default_locale', r.default_locale,
      'menu_updated_at', r.menu_updated_at,
      'menu_theme', r.menu_theme,
      'show_branding', not coalesce((r.plan_features ->> 'remove_branding')::boolean, false)
    ),
    'branches', coalesce(public.get_public_menu_branches(r.id), '[]'::jsonb),
    'hours', coalesce((
      select jsonb_agg(jsonb_build_object('weekday', h.weekday, 'opens_at', to_char(h.opens_at, 'HH24:MI'), 'closes_at', to_char(h.closes_at, 'HH24:MI')) order by h.weekday, h.opens_at)
      from public.opening_hours h where h.restaurant_id = r.id and h.branch_id is null
    ), '[]'::jsonb),
    -- Specials from yesterday onwards: the client picks "today" in the restaurant's timezone,
    -- so a cached page stays correct across midnight.
    'specials', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', s.id, 'valid_on', s.valid_on, 'dish_id', s.dish_id,
        'title_fr', s.title_fr, 'title_en', s.title_en, 'title_ar', s.title_ar,
        'description_fr', s.description_fr, 'description_en', s.description_en, 'description_ar', s.description_ar,
        'price_fcfa', s.price_fcfa,
        'image_path', (select d.image_path from public.dishes d where d.id = s.dish_id)
      ) order by s.valid_on, s.position)
      from public.daily_specials s
      where s.restaurant_id = r.id and s.valid_on between current_date - 1 and current_date + 7
    ), '[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name_fr', c.name_fr, 'name_en', c.name_en, 'name_ar', c.name_ar,
        'description_fr', c.description_fr, 'description_en', c.description_en, 'description_ar', c.description_ar,
        'dishes', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', d.id, 'name_fr', d.name_fr, 'name_en', d.name_en, 'name_ar', d.name_ar,
            'description_fr', d.description_fr, 'description_en', d.description_en, 'description_ar', d.description_ar,
            'price_fcfa', d.price_fcfa, 'image_path', d.image_path, 'tags', d.tags,
            'available', d.available,
            'variants', coalesce((
              select jsonb_agg(jsonb_build_object('id', v.id, 'name_fr', v.name_fr, 'name_en', v.name_en, 'name_ar', v.name_ar, 'price_fcfa', v.price_fcfa) order by v.position, v.price_fcfa)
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

