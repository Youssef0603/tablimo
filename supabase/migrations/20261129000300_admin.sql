-- Super-admin helpers. Every function checks is_platform_admin() itself.

create or replace function public.log_admin_action(p_restaurant uuid, p_action text, p_details jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.audit_log (actor_id, restaurant_id, action, details) values ((select auth.uid()), p_restaurant, p_action, p_details);
end $$;

create or replace function public.admin_list_restaurants(p_query text default null, p_filter text default 'all')
returns table (
  id uuid, name text, slug text, status public.restaurant_status, published boolean, plan_id text, plan_name text,
  paid_until date, menu_updated_at timestamptz, created_at timestamptz, views_7d bigint, dishes bigint,
  owner_email text, owner_phone text
) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
  select r.id, r.name, r.slug::text, r.status, r.published, r.plan_id, p.name,
    (select max(s.paid_until) from public.subscriptions s where s.restaurant_id = r.id and s.status = 'active'),
    r.menu_updated_at, r.created_at,
    coalesce((select sum(c.count) from public.daily_counters c where c.restaurant_id = r.id and c.metric = 'menu_view' and c.day >= current_date - 6), 0),
    (select count(*) from public.dishes d where d.restaurant_id = r.id),
    (select pr.email from public.memberships m join public.profiles pr on pr.id = m.user_id where m.restaurant_id = r.id and m.role = 'owner' order by m.created_at limit 1),
    (select pr.phone from public.memberships m join public.profiles pr on pr.id = m.user_id where m.restaurant_id = r.id and m.role = 'owner' order by m.created_at limit 1)
  from public.restaurants r join public.plans p on p.id = r.plan_id
  where (p_query is null or p_query = '' or r.name ilike '%' || p_query || '%' or r.slug::text ilike '%' || p_query || '%')
    and case p_filter
      when 'paid' then r.plan_id <> 'free'
      when 'expiring' then exists (select 1 from public.subscriptions s where s.restaurant_id = r.id and s.status = 'active' and s.paid_until between current_date and current_date + 7)
      when 'suspended' then r.status = 'suspended'
      when 'unpublished' then not r.published
      else true end
  order by r.created_at desc
  limit 200;
end $$;

-- Daily job: expired paid subscriptions fall back to the default plan.
create or replace function public.expire_subscriptions()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  n integer;
  default_plan text;
begin
  select id into default_plan from public.plans where is_default limit 1;
  update public.subscriptions set status = 'expired' where status = 'active' and paid_until < current_date;
  with downgraded as (
    update public.restaurants r set plan_id = default_plan
    where r.plan_id <> default_plan
      and not exists (select 1 from public.subscriptions s where s.restaurant_id = r.id and s.status = 'active' and (s.paid_until is null or s.paid_until >= current_date))
    returning r.id
  ), logged as (
    insert into public.audit_log (restaurant_id, action, details)
    select d.id, 'subscription.expired', jsonb_build_object('plan', default_plan) from downgraded d
    returning 1
  )
  select count(*) into n from logged;
  return n;
end $$;
revoke execute on function public.expire_subscriptions() from public, anon, authenticated;

-- Schedule it with pg_cron when available (Supabase hosted + local).
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('tablimo-expire-subscriptions', '15 0 * * *', 'select public.expire_subscriptions()');
exception when others then
  raise notice 'pg_cron not available, schedule expire_subscriptions() externally';
end $$;

grant execute on function public.log_admin_action(uuid, text, jsonb), public.admin_list_restaurants(text, text) to authenticated;
revoke execute on function public.log_admin_action(uuid, text, jsonb), public.admin_list_restaurants(text, text) from anon;
