-- Onboarding helper: is this slug free and valid? (doesn't reveal anything else)
create or replace function public.is_slug_available(p_slug text)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_slug ~ '^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$'
     and p_slug not in ('admin','api','app','dashboard','design','login','logout','signup','inscription','connexion',
       'auth','static','_next','public','assets','img','images','offline','settings','help','aide',
       'tarifs','pricing','about','legal','privacy','terms','www','mail','support','status')
     and not exists (select 1 from public.restaurants r where r.slug = p_slug::extensions.citext);
$$;
revoke execute on function public.is_slug_available(text) from public, anon;
grant execute on function public.is_slug_available(text) to authenticated;
