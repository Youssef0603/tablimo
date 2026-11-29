-- Password sign-in (no SMS / e-mail provider needed).
-- Phone users sign in with their number: the auth identity is a technical e-mail
-- "p<digits>@phone.<domain>" (never used to send mail); the real number lives in
-- raw_user_meta_data.phone and profiles.phone.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, phone, full_name)
  values (
    new.id,
    case when new.email like 'p%@phone.%' then null else new.email end,
    coalesce(new.phone, new.raw_user_meta_data ->> 'phone'),
    new.raw_user_meta_data ->> 'full_name'
  )
  on conflict (id) do nothing;
  return new;
end $$;

-- Invitations: match the invited e-mail or phone against the user's profile.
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
  select lower(p.email), regexp_replace(coalesce(p.phone, ''), '\D', '', 'g') into u_email, u_phone from public.profiles p where p.id = uid;
  if not (
    (inv.email is not null and lower(inv.email::text) = u_email)
    or (inv.phone is not null and regexp_replace(inv.phone, '\D', '', 'g') = u_phone)
  ) then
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
