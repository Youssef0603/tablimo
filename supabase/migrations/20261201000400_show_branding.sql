-- Decided by the owner on 2026-12-01: every menu shows the small "Menu créé avec Tablimo" footer
-- (free advertising on each scan). The plan option stays, for a possible premium plan without it.
update public.plans set features = features || '{"remove_branding": false}'::jsonb where id = 'tablimo';
