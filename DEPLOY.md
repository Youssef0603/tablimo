# Deploying Tablimo

Production = **Cloudflare Workers** (Next.js via OpenNext) + **Supabase** (Postgres, Auth, Storage).
Every secret lives in environment variables; nothing secret is committed.

## 1. Supabase (database, auth, storage)
1. Create a project at supabase.com (region: closest to Abidjan → `eu-west` / Paris or Frankfurt). Pro plan ($25/mo) for daily backups.
2. Link and push the schema:
   ```bash
   pnpm supabase login
   pnpm supabase link --project-ref <ref>
   pnpm supabase db push          # applies supabase/migrations/*
   ```
   Do **not** run `seed.sql` or `pnpm db:photos` in production (demo data only).
3. Auth settings (Dashboard → Authentication) — **no e-mail or SMS provider needed**:
   - Providers → Email: enabled, **"Confirm email" OFF** (owners sign in with phone or e-mail + password).
   - Providers → Phone: leave disabled (phone numbers are used as a login with a password, no SMS is sent).
   - Site URL `https://tablimo.com`.
   - Set `NEXT_PUBLIC_SUPPORT_WHATSAPP` to your team's WhatsApp number (used for "mot de passe oublié").
   - Later, if you want codes by SMS/e-mail, enable a provider here; the app can switch back to codes.
4. Create your account on the site, then make yourself platform admin (SQL editor):
   ```sql
   insert into platform_admins (user_id) select id from auth.users where email = 'you@example.com';
   -- signed up with a phone number? use: where email = 'p2250700000000@phone.tablimo.com'
   ```
5. `pg_cron` is enabled by the migrations: subscriptions expire nightly (00:15 UTC).

## Business model (paid-only)
- No free plan (the database refuses a plan priced 0). One plan, **Tablimo — 10 000 FCFA/mois, everything included**, is created by migration; edit its price, limits and features in `/admin/formules`.
- **Your admin account:** run `pnpm admin:create` yourself (with the production Supabase URL and service key in the environment). Sign in at `/admin/connexion`.
- **No self-sign-up.** Restaurants send a request on WhatsApp; you create them in `/admin`. In the hosted Supabase dashboard, turn **off** "Allow new users to sign up" (Authentication settings). A menu is visible to diners **only while its subscription is paid** (+3 days of grace).
- Payment v1 is manual: the owner pays by Wave / Orange Money to `NEXT_PUBLIC_PAYMENT_WAVE` / `NEXT_PUBLIC_PAYMENT_ORANGE_MONEY`, tells you on WhatsApp, you record it in `/admin` → restaurant → "Enregistrer un paiement" (the menu goes online immediately). Expired subscriptions are closed nightly by pg_cron.

## 2. Cloudflare (hosting + edge cache)
1. Workers Paid plan ($5/mo). Create the cache resources once:
   ```bash
   pnpm exec wrangler login
   pnpm exec wrangler r2 bucket create tablimo-next-cache
   pnpm exec wrangler d1 create tablimo-tag-cache     # copy the id into wrangler.jsonc
   ```
2. Secrets (runtime):
   ```bash
   pnpm exec wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   pnpm exec wrangler secret put REVALIDATE_SECRET
   ```
3. Build-time public values: create `.env.production` (not committed) with
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL=https://tablimo.com`,
   `NEXT_PUBLIC_SENTRY_DSN` (optional), `NEXT_PUBLIC_IMAGE_BASE_URL` (optional, see below).
4. Deploy: `pnpm cf:deploy`. Add the custom domain `tablimo.com` to the Worker.
5. Local check of the production bundle on the real Workers runtime: `pnpm cf:preview` (port 8787, uses `.dev.vars`).

## 3. Images
Photos are resized on the owner's phone (400/800/1200 px WebP) and stored in the Supabase `menu-images` bucket with a 1-year cache header.
To keep egress near zero at scale, put Cloudflare in front: create `img.tablimo.com` as a proxied CNAME / Worker route to
`<project>.supabase.co/storage/v1/object/public/menu-images` and set `NEXT_PUBLIC_IMAGE_BASE_URL=https://img.tablimo.com`.
(Migration to R2 later only requires changing that base URL and the upload target.)

## 4. Monitoring
Create a free Sentry project (platform "JavaScript"), copy the DSN into `NEXT_PUBLIC_SENTRY_DSN`. Browser errors, server
render/action errors (`src/instrumentation.ts`) and error boundaries are reported without the Sentry SDK.

## 5. Checklist after deploy
- Open `/{slug}` of a published restaurant twice: the second response must be served from cache (`x-nextjs-cache: HIT`).
- Edit a price in the dashboard: the public menu updates on next load.
- `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` respond.
