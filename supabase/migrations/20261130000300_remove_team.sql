-- No team feature: one owner account per restaurant. Only the platform can grant,
-- change or revoke access (admin "create restaurant" / "transfer ownership").
-- memberships stays: it is what links an owner to a restaurant and what RLS checks.

drop function if exists public.accept_invitation(text);
drop function if exists public.invitation_preview(text);
drop table if exists public.invitations;

-- Remove any staff access that was granted before.
delete from public.memberships where role <> 'owner';

drop policy memberships_insert on public.memberships;
drop policy memberships_update on public.memberships;
drop policy memberships_delete on public.memberships;
create policy memberships_insert on public.memberships for insert to authenticated
  with check (public.is_platform_admin());
create policy memberships_update on public.memberships for update to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy memberships_delete on public.memberships for delete to authenticated
  using (public.is_platform_admin());

update public.plans set limits = limits - 'max_members';
