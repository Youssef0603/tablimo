-- Keep the database small at scale: delete visit statistics older than the longest
-- history any plan offers (plus a small margin). Runs nightly with pg_cron.
-- Audit-log page views (support mode) are also trimmed after 90 days.
create or replace function public.purge_old_stats()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  keep_days int;
  n int;
begin
  select greatest(coalesce(max((limits ->> 'stats_history_days')::int), 365), 30) + 31
    into keep_days from public.plans;
  delete from public.daily_counters where day < current_date - keep_days;
  get diagnostics n = row_count;
  delete from public.audit_log where action = 'support.page_view' and created_at < now() - interval '90 days';
  return n;
end $$;
revoke execute on function public.purge_old_stats() from public, anon, authenticated;

create index if not exists daily_counters_day on public.daily_counters (day);

do $$
begin
  perform cron.schedule('tablimo-purge-old-stats', '45 0 * * *', 'select public.purge_old_stats()');
exception when others then
  raise notice 'pg_cron not available, schedule purge_old_stats() externally';
end $$;
