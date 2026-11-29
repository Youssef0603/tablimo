-- Paid-only platform: no free plan. Restaurants can build their menu for free, but it is
-- only visible to diners while their subscription is paid (plus a short grace period).

-- Plans are reference data: shipped by migration so production has them too. Editable in /admin/formules.
insert into public.plans (id, name, price_fcfa_monthly, is_default, sort, limits, features) values
('essentiel', 'Essentiel', 5000, false, 0,
  '{"max_dishes": 150, "max_photos": 150, "stats_history_days": 30, "max_branches": 1, "max_table_codes": 0, "max_members": 2}',
  '{"remove_branding": true, "translations": true, "table_qr": false, "menu_import_help": false}'),
('pro', 'Pro', 10000, false, 1,
  '{"max_dishes": 500, "max_photos": 500, "stats_history_days": 365, "max_branches": 5, "max_table_codes": 100, "max_members": 10}',
  '{"remove_branding": true, "translations": true, "table_qr": true, "menu_import_help": true}')
on conflict (id) do nothing;

-- Retire the free plan if a database still has it.
update public.restaurants set plan_id = 'essentiel' where plan_id = 'free';
update public.subscriptions set plan_id = 'essentiel' where plan_id = 'free';
update public.plans set is_default = false where is_default;
delete from public.plans where id = 'free';
update public.plans set is_default = true where id = 'essentiel';
alter table public.restaurants alter column plan_id set default 'essentiel';
-- No free plans, ever.
alter table public.plans add constraint plans_paid check (price_fcfa_monthly > 0);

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
    new.plan_id := coalesce(default_plan, 'essentiel');
    new.status := 'active';
    new.created_by := (select auth.uid());
  elsif new.plan_id is distinct from old.plan_id or new.status is distinct from old.status then
    raise exception 'Only the platform can change plan or status' using errcode = '42501';
  end if;
  return new;
end $$;

-- Paid up (or within the grace period)?
create or replace function public.subscription_grace_days()
returns integer language sql immutable as $$ select 3 $$;

create or replace function public.has_active_subscription(rid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subscriptions s
    where s.restaurant_id = rid and s.status = 'active'
      and (s.paid_until is null or s.paid_until >= current_date - public.subscription_grace_days())
  );
$$;

-- Subscription summary for the owner's dashboard (members only).
create or replace function public.subscription_state(rid uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  last public.subscriptions;
begin
  if not public.has_role(rid, 'editor') then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into last from public.subscriptions s where s.restaurant_id = rid and s.status = 'active'
  order by s.paid_until desc nulls first limit 1;
  return jsonb_build_object(
    'active', public.has_active_subscription(rid),
    'paid_until', last.paid_until,
    'in_grace', last.paid_until is not null and last.paid_until < current_date and public.has_active_subscription(rid),
    'grace_days', public.subscription_grace_days()
  );
end $$;
grant execute on function public.subscription_state(uuid) to authenticated;
revoke execute on function public.subscription_state(uuid) from anon, public;

-- Nightly: mark lapsed subscriptions expired (menus go offline via has_active_subscription).
create or replace function public.expire_subscriptions()
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  with expired as (
    update public.subscriptions set status = 'expired'
    where status = 'active' and paid_until < current_date - public.subscription_grace_days()
    returning restaurant_id
  ), logged as (
    insert into public.audit_log (restaurant_id, action, details)
    select distinct e.restaurant_id, 'subscription.expired', '{}'::jsonb from expired e
    returning 1
  )
  select count(*) into n from logged;
  return n;
end $$;
revoke execute on function public.expire_subscriptions() from public, anon, authenticated;

create or replace function public.list_public_slugs()
returns table (slug text, menu_updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.slug::text, r.menu_updated_at from public.restaurants r
  where r.published and r.status = 'active' and public.has_active_subscription(r.id)
  order by r.menu_updated_at desc;
$$;

drop function public.admin_list_restaurants(text, text);
create function public.admin_list_restaurants(p_query text default null, p_filter text default 'all')
returns table (
  id uuid, name text, slug text, status public.restaurant_status, published boolean, plan_id text, plan_name text,
  paid_until date, subscription_active boolean, menu_updated_at timestamptz, created_at timestamptz, views_7d bigint, dishes bigint,
  owner_email text, owner_phone text
) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
  select r.id, r.name, r.slug::text, r.status, r.published, r.plan_id, p.name,
    (select max(s.paid_until) from public.subscriptions s where s.restaurant_id = r.id and s.status = 'active'),
    public.has_active_subscription(r.id),
    r.menu_updated_at, r.created_at,
    coalesce((select sum(c.count) from public.daily_counters c where c.restaurant_id = r.id and c.metric = 'menu_view' and c.day >= current_date - 6), 0),
    (select count(*) from public.dishes d where d.restaurant_id = r.id),
    (select pr.email from public.memberships m join public.profiles pr on pr.id = m.user_id where m.restaurant_id = r.id and m.role = 'owner' order by m.created_at limit 1),
    (select pr.phone from public.memberships m join public.profiles pr on pr.id = m.user_id where m.restaurant_id = r.id and m.role = 'owner' order by m.created_at limit 1)
  from public.restaurants r join public.plans p on p.id = r.plan_id
  where (p_query is null or p_query = '' or r.name ilike '%' || p_query || '%' or r.slug::text ilike '%' || p_query || '%')
    and case p_filter
      when 'paid' then public.has_active_subscription(r.id)
      when 'unpaid' then not public.has_active_subscription(r.id)
      when 'expiring' then exists (select 1 from public.subscriptions s where s.restaurant_id = r.id and s.status = 'active' and s.paid_until between current_date - public.subscription_grace_days() and current_date + 7)
      when 'suspended' then r.status = 'suspended'
      when 'unpublished' then not r.published
      else true end
  order by r.created_at desc
  limit 200;
end $$;
grant execute on function public.admin_list_restaurants(text, text) to authenticated;
revoke execute on function public.admin_list_restaurants(text, text) from anon;

-- Public menu: only for restaurants with an active subscription.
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
      'tagline_fr', r.tagline_fr, 'tagline_en', r.tagline_en, 'cuisine', r.cuisine,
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

