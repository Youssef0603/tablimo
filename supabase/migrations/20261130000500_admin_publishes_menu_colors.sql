-- Only the platform puts a menu online; restaurants get an optional custom menu background colour.
alter table public.restaurants add column menu_bg text check (menu_bg ~ '^#[0-9A-Fa-f]{6}$');

create or replace function public.guard_restaurant_admin_columns()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  default_plan text;
begin
  if public.is_privileged() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    select id into default_plan from public.plans where is_default limit 1;
    new.plan_id := coalesce(default_plan, 'tablimo');
    new.status := 'active';
    new.published := false;
    new.created_by := (select auth.uid());
  elsif new.plan_id is distinct from old.plan_id or new.status is distinct from old.status
     or new.published is distinct from old.published then
    raise exception 'Only the platform can change plan, status or publication' using errcode = '42501';
  end if;
  return new;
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
      'menu_theme', r.menu_theme, 'menu_bg', r.menu_bg,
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
