-- Yearly price (decided by the owner on 2026-12-01): 10 000 FCFA/month or 100 000 FCFA/year (2 months free).
-- Null = no yearly offer for that plan (12 months then cost 12 × the monthly price).
alter table public.plans add column price_fcfa_yearly integer
  check (price_fcfa_yearly is null or price_fcfa_yearly > 0);

update public.plans set price_fcfa_yearly = 100000 where id = 'tablimo';
