-- One plan only: "Tablimo", 10 000 FCFA / month, everything included.
-- The plans table stays (price, limits and features remain editable in /admin/formules),
-- but Essentiel and Pro are merged into this single plan.

insert into public.plans (id, name, price_fcfa_monthly, is_default, sort, limits, features) values
('tablimo', 'Tablimo', 10000, false, 0,
  '{"max_dishes": 500, "max_photos": 500, "stats_history_days": 365, "max_branches": 5, "max_table_codes": 100, "max_members": 10}',
  '{"remove_branding": true, "translations": true, "table_qr": true, "menu_import_help": true}')
on conflict (id) do nothing;

-- Everyone moves to the single plan (payment history keeps its amounts).
update public.restaurants set plan_id = 'tablimo' where plan_id in ('essentiel', 'pro');
update public.subscriptions set plan_id = 'tablimo' where plan_id in ('essentiel', 'pro');

update public.plans set is_default = false where is_default;
delete from public.plans where id in ('essentiel', 'pro');
update public.plans set is_default = true where id = 'tablimo';
alter table public.restaurants alter column plan_id set default 'tablimo';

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
    new.created_by := (select auth.uid());
  elsif new.plan_id is distinct from old.plan_id or new.status is distinct from old.status then
    raise exception 'Only the platform can change plan or status' using errcode = '42501';
  end if;
  return new;
end $$;
