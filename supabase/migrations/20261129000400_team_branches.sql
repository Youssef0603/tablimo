-- Team invitations and branches.

-- Accept an invitation. The token is the secret; if the invitation names an e-mail or phone,
-- the signed-in user must match it. Enforces the plan's member limit.
create or replace function public.accept_invitation(p_token text)
returns uuid language plpgsql volatile security definer set search_path = '' as $$
declare
  inv public.invitations;
  uid uuid := (select auth.uid());
  u_email text;
  u_phone text;
  lim int;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  select * into inv from public.invitations where token = p_token for update;
  if not found then raise exception 'invitation_not_found' using errcode = 'P0002'; end if;
  if inv.accepted_at is not null then raise exception 'invitation_used' using errcode = 'P0001'; end if;
  if inv.expires_at < now() then raise exception 'invitation_expired' using errcode = 'P0001'; end if;
  select lower(email), regexp_replace(coalesce(phone, ''), '\D', '', 'g') into u_email, u_phone from auth.users where id = uid;
  if (inv.email is not null and lower(inv.email::text) is distinct from u_email)
     and (inv.phone is null or regexp_replace(inv.phone, '\D', '', 'g') is distinct from u_phone) then
    raise exception 'invitation_wrong_user' using errcode = 'P0001';
  end if;
  if inv.email is null and inv.phone is not null and regexp_replace(inv.phone, '\D', '', 'g') is distinct from u_phone then
    raise exception 'invitation_wrong_user' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.memberships m where m.restaurant_id = inv.restaurant_id and m.user_id = uid) then
    lim := public.plan_limit(inv.restaurant_id, 'max_members');
    if lim is not null and (select count(*) from public.memberships m where m.restaurant_id = inv.restaurant_id) >= lim then
      raise exception 'plan_limit:max_members:%', lim using errcode = 'P0001';
    end if;
    insert into public.memberships (restaurant_id, user_id, role) values (inv.restaurant_id, uid, inv.role);
  end if;
  update public.invitations set accepted_at = now(), accepted_by = uid where id = inv.id;
  return inv.restaurant_id;
end $$;

-- Minimal public info shown on the invitation page before accepting.
create or replace function public.invitation_preview(p_token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('restaurant', r.name, 'role', i.role, 'expired', i.expires_at < now(), 'used', i.accepted_at is not null)
  from public.invitations i join public.restaurants r on r.id = i.restaurant_id where i.token = p_token;
$$;

grant execute on function public.accept_invitation(text), public.invitation_preview(text) to authenticated;
revoke execute on function public.accept_invitation(text), public.invitation_preview(text) from anon, public;
grant execute on function public.invitation_preview(text) to authenticated;

-- Branch limit per plan.
create or replace function public.enforce_branch_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare lim int;
begin
  if public.is_privileged() then return new; end if;
  lim := public.plan_limit(new.restaurant_id, 'max_branches');
  if lim is not null and (select count(*) from public.branches b where b.restaurant_id = new.restaurant_id) >= lim then
    raise exception 'plan_limit:max_branches:%', lim using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger branches_limit before insert on public.branches for each row execute function public.enforce_branch_limit();

-- Public menu: include branches (addresses) when there is more than one.
create or replace function public.get_public_menu_branches(rid uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', b.name, 'address', b.address, 'phone', b.phone, 'whatsapp', b.whatsapp) order by b.is_main desc, b.position), '[]'::jsonb)
  from public.branches b where b.restaurant_id = rid having count(*) > 1;
$$;
revoke execute on function public.get_public_menu_branches(uuid) from public, anon, authenticated;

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

