-- Readable addresses: dishes and categories get a short name-based slug, unique per restaurant
-- ("poulet-braise", "poulet-braise-2"). Database ids never appear in URLs.
create extension if not exists unaccent with schema extensions;

create or replace function public.slugify(t text)
returns text language sql stable set search_path = '' as $$
  select left(trim(both '-' from regexp_replace(lower(extensions.unaccent(coalesce(t, ''))), '[^a-z0-9]+', '-', 'g')), 60);
$$;

create or replace function public.set_item_slug()
returns trigger language plpgsql set search_path = '' as $$
declare
  base text;
  candidate text;
  n int := 1;
  taken boolean;
begin
  if tg_op = 'UPDATE' and new.name_fr is not distinct from old.name_fr and new.slug is not null then
    return new;
  end if;
  base := public.slugify(new.name_fr);
  if base = '' then base := case tg_table_name when 'dishes' then 'plat' else 'categorie' end; end if;
  if base = 'nouveau' then base := 'nouveau-plat'; end if;
  candidate := base;
  loop
    execute format('select exists (select 1 from public.%I where restaurant_id = $1 and slug = $2 and id <> $3)', tg_table_name)
      into taken using new.restaurant_id, candidate, new.id;
    exit when not taken;
    n := n + 1;
    candidate := left(base, 56) || '-' || n;
  end loop;
  new.slug := candidate;
  return new;
end $$;

alter table public.dishes add column slug text;
alter table public.categories add column slug text;
create trigger dishes_slug before insert or update of name_fr, slug on public.dishes for each row execute function public.set_item_slug();
create trigger categories_slug before insert or update of name_fr, slug on public.categories for each row execute function public.set_item_slug();

-- Backfill existing rows (one by one, so each sees the slugs already given).
do $$
declare rec record;
begin
  for rec in select id from public.categories order by restaurant_id, position, created_at loop
    update public.categories set slug = null where id = rec.id;
  end loop;
  for rec in select id from public.dishes order by restaurant_id, position, created_at loop
    update public.dishes set slug = null where id = rec.id;
  end loop;
end $$;

alter table public.dishes alter column slug set not null;
alter table public.categories alter column slug set not null;
create unique index dishes_restaurant_slug on public.dishes (restaurant_id, slug);
create unique index categories_restaurant_slug on public.categories (restaurant_id, slug);

-- Filled by the trigger; the default only lets inserts omit it.
alter table public.dishes alter column slug set default '';
alter table public.categories alter column slug set default '';
