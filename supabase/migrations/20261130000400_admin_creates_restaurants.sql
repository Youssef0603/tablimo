-- No self-service: only the platform creates restaurants (after a call/meeting and payment).
-- Public account sign-up is also disabled in the auth settings.
create or replace function public.create_restaurant(p_name text, p_slug text)
returns public.restaurants language plpgsql volatile security definer set search_path = '' as $$
declare
  r public.restaurants;
begin
  if not public.is_platform_admin() then
    raise exception 'Only the platform can create restaurants' using errcode = '42501';
  end if;
  insert into public.restaurants (name, slug) values (p_name, lower(p_slug)) returning * into r;
  insert into public.audit_log (actor_id, restaurant_id, action, details)
  values ((select auth.uid()), r.id, 'restaurant.create_on_behalf', jsonb_build_object('slug', r.slug));
  return r;
end $$;
