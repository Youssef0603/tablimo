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
   Do **not** run `seed.sql` in production (demo data only).
3. Auth settings (Dashboard → Authentication):
   - Site URL `https://tablimo.com`, redirect URLs `https://tablimo.com/**`.
   - E-mail: add an SMTP provider (e.g. Resend / Brevo free tier) and paste `supabase/templates/magic_link.html` as the Magic Link template (subject « Votre code de connexion Tablimo »).
   - Phone (optional, paid per SMS): enable a provider (Twilio, Vonage…). Until then, owners sign in by e-mail.
4. Make yourself platform admin (SQL editor), after signing in once:
   ```sql
   insert into platform_admins (user_id) select id from auth.users where email = 'you@example.com';
   ```
5. `pg_cron` is enabled by the migrations: subscriptions expire nightly (00:15 UTC).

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
