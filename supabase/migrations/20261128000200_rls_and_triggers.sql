-- Row Level Security, role helpers and protective triggers.

-- ---------------------------------------------------------------------------
-- Helpers (security definer so policies don't recurse through RLS)
-- ---------------------------------------------------------------------------
create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.platform_admins a where a.user_id = (select auth.uid()));
$$;

-- True for platform admins, the service role, and direct database connections
-- (migrations / seed). Every API request carries JWT claims; direct connections don't.
create or replace function public.is_privileged()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_platform_admin()
      or coalesce((select auth.jwt()) ->> 'role', 'service_role') = 'service_role';
$$;

create or replace function public.role_rank(r public.member_role)
returns integer language sql immutable as $$
  select case r when 'owner' then 3 when 'manager' then 2 when 'editor' then 1 end;
$$;

-- Does the current user have at least `min_role` in restaurant `rid`? Platform admins always do.
create or replace function public.has_role(rid uuid, min_role public.member_role)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_platform_admin() or exists (
    select 1 from public.memberships m
    where m.restaurant_id = rid
      and m.user_id = (select auth.uid())
      and public.role_rank(m.role) >= public.role_rank(min_role)
  );
$$;

create or replace function public.shares_restaurant_with(other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships a
    join public.memberships b on a.restaurant_id = b.restaurant_id
    where a.user_id = (select auth.uid()) and b.user_id = other
  );
$$;


-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger restaurants_touch before update on public.restaurants for each row execute function public.touch_updated_at();
create trigger categories_touch before update on public.categories for each row execute function public.touch_updated_at();
create trigger dishes_touch before update on public.dishes for each row execute function public.touch_updated_at();

-- New auth user -> profile row.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, phone, full_name)
  values (new.id, new.email, new.phone, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Plan and status are controlled by the platform only (billing / suspension).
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
    new.plan_id := coalesce(default_plan, 'free');
    new.status := 'active';
    new.created_by := (select auth.uid());
  elsif new.plan_id is distinct from old.plan_id or new.status is distinct from old.status then
    raise exception 'Only the platform can change plan or status' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger restaurants_guard before insert or update on public.restaurants
  for each row execute function public.guard_restaurant_admin_columns();

-- The user who creates a restaurant becomes its owner (admins create on behalf, then transfer).
create or replace function public.add_creator_as_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not public.is_platform_admin() then
    insert into public.memberships (restaurant_id, user_id, role) values (new.id, (select auth.uid()), 'owner');
  end if;
  return new;
end $$;
create trigger restaurants_add_owner after insert on public.restaurants
  for each row execute function public.add_creator_as_owner();

-- Never leave a restaurant without an owner.
create or replace function public.guard_last_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner') then
    -- Allow cascade deletes when the restaurant itself is being removed.
    if not exists (select 1 from public.restaurants r where r.id = old.restaurant_id) then
      return coalesce(new, old);
    end if;
    if not exists (
      select 1 from public.memberships m
      where m.restaurant_id = old.restaurant_id and m.role = 'owner' and m.user_id <> old.user_id
    ) then
      raise exception 'A restaurant must keep at least one owner' using errcode = '23514';
    end if;
  end if;
  return coalesce(new, old);
end $$;
create trigger memberships_guard_owner before update or delete on public.memberships
  for each row execute function public.guard_last_owner();

-- Any menu change bumps restaurants.menu_updated_at (used for cache keys / sitemap).
create or replace function public.bump_menu_updated_at()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.restaurants set menu_updated_at = now()
  where id = coalesce(new.restaurant_id, old.restaurant_id);
  return coalesce(new, old);
end $$;
create trigger categories_bump after insert or update or delete on public.categories for each row execute function public.bump_menu_updated_at();
create trigger dishes_bump after insert or update or delete on public.dishes for each row execute function public.bump_menu_updated_at();
create trigger variants_bump after insert or update or delete on public.dish_variants for each row execute function public.bump_menu_updated_at();
create trigger specials_bump after insert or update or delete on public.daily_specials for each row execute function public.bump_menu_updated_at();
create trigger hours_bump after insert or update or delete on public.opening_hours for each row execute function public.bump_menu_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.platform_admins enable row level security;
alter table public.plans enable row level security;
alter table public.restaurants enable row level security;
alter table public.branches enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.categories enable row level security;
alter table public.dishes enable row level security;
alter table public.dish_variants enable row level security;
alter table public.branch_dish_overrides enable row level security;
alter table public.daily_specials enable row level security;
alter table public.opening_hours enable row level security;
alter table public.table_codes enable row level security;
alter table public.menu_imports enable row level security;
alter table public.subscriptions enable row level security;
alter table public.daily_counters enable row level security;
alter table public.audit_log enable row level security;

-- Anonymous visitors never read tables directly: the public menu goes through
-- get_public_menu() and analytics through track_event().
revoke all on all tables in schema public from anon;
grant select on public.plans to anon;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_restaurant_with(id) or public.is_platform_admin());
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- platform_admins: you can only see whether you are one. Writes: service role only.
create policy platform_admins_self on public.platform_admins for select to authenticated
  using (user_id = (select auth.uid()));

-- plans: public catalogue, admin writes
create policy plans_read on public.plans for select to anon, authenticated using (active or public.is_platform_admin());
create policy plans_admin on public.plans for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- restaurants
create policy restaurants_select on public.restaurants for select to authenticated
  using (public.has_role(id, 'editor'));
-- No direct INSERT policy: restaurants are created through create_restaurant() (public_api migration),
-- which makes the creator the owner atomically. Platform admins may insert directly.
create policy restaurants_admin_insert on public.restaurants for insert to authenticated
  with check (public.is_platform_admin());
create policy restaurants_update on public.restaurants for update to authenticated
  using (public.has_role(id, 'manager')) with check (public.has_role(id, 'manager'));
create policy restaurants_delete on public.restaurants for delete to authenticated
  using (public.has_role(id, 'owner'));

-- memberships: members see the team; only owners manage it
create policy memberships_select on public.memberships for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role(restaurant_id, 'editor'));
create policy memberships_insert on public.memberships for insert to authenticated
  with check (public.has_role(restaurant_id, 'owner'));
create policy memberships_update on public.memberships for update to authenticated
  using (public.has_role(restaurant_id, 'owner')) with check (public.has_role(restaurant_id, 'owner'));
create policy memberships_delete on public.memberships for delete to authenticated
  using (public.has_role(restaurant_id, 'owner') or user_id = (select auth.uid()));

-- invitations: managers+ invite
create policy invitations_rw on public.invitations for all to authenticated
  using (public.has_role(restaurant_id, 'manager')) with check (public.has_role(restaurant_id, 'manager'));

-- Menu content: any member reads, editors+ write.
do $$
declare t text;
begin
  foreach t in array array['categories','dishes','dish_variants','daily_specials','menu_imports'] loop
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (public.has_role(restaurant_id, ''editor''))', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (public.has_role(restaurant_id, ''editor''))', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (public.has_role(restaurant_id, ''editor'')) with check (public.has_role(restaurant_id, ''editor''))', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (public.has_role(restaurant_id, ''editor''))', t);
  end loop;
  -- Restaurant settings: any member reads, managers+ write.
  foreach t in array array['branches','branch_dish_overrides','opening_hours','table_codes'] loop
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (public.has_role(restaurant_id, ''editor''))', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (public.has_role(restaurant_id, ''manager''))', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (public.has_role(restaurant_id, ''manager'')) with check (public.has_role(restaurant_id, ''manager''))', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (public.has_role(restaurant_id, ''manager''))', t);
  end loop;
end $$;

-- subscriptions: managers+ read their own; only admins write
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (public.has_role(restaurant_id, 'manager'));
create policy subscriptions_admin on public.subscriptions for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());

-- daily_counters: members read; written only through track_event()
create policy counters_select on public.daily_counters for select to authenticated
  using (public.has_role(restaurant_id, 'editor'));

-- audit_log: admins read; written by security definer functions / server
create policy audit_admin_read on public.audit_log for select to authenticated
  using (public.is_platform_admin());

-- ---------------------------------------------------------------------------
-- Storage: public image bucket, files stored under "{restaurant_id}/..."
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 5242880, array['image/webp', 'image/avif', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit)
values ('menu-imports', 'menu-imports', false, 15728640)
on conflict (id) do nothing;

create or replace function public.storage_restaurant_id(object_name text)
returns uuid language sql immutable as $$
  select case when split_part(object_name, '/', 1) ~ '^[0-9a-f-]{36}$'
              then split_part(object_name, '/', 1)::uuid end;
$$;

create policy menu_images_write on storage.objects for insert to authenticated
  with check (bucket_id in ('menu-images', 'menu-imports') and public.has_role(public.storage_restaurant_id(name), 'editor'));
create policy menu_images_update on storage.objects for update to authenticated
  using (bucket_id in ('menu-images', 'menu-imports') and public.has_role(public.storage_restaurant_id(name), 'editor'));
create policy menu_images_delete on storage.objects for delete to authenticated
  using (bucket_id in ('menu-images', 'menu-imports') and public.has_role(public.storage_restaurant_id(name), 'editor'));
-- Members can list their own files (needed for upsert). Public image URLs don't go through RLS.
create policy menu_files_read on storage.objects for select to authenticated
  using (bucket_id in ('menu-images', 'menu-imports') and public.has_role(public.storage_restaurant_id(name), 'editor'));
