# Deploying Tablimo

Production = **Cloudflare Workers** (Next.js via OpenNext, edge cache) + **Supabase** (Postgres, Auth, Storage).
Every secret lives in environment variables; nothing secret is committed.

Monthly cost: Cloudflare Workers Paid **$5** + Supabase **$0 (Free) → $25 (Pro, daily backups)** + domain ~$12/year.

## 0. Accounts (done by the owner)
1. **Domain**: buy `tablimo.com` (Cloudflare Registrar is the cheapest and puts DNS on Cloudflare directly).
2. **Cloudflare**: account + **Workers Paid** plan ($5/month).
3. **Supabase**: new project, region **eu-west-3 (Paris)** (closest to Abidjan). Keep the database password somewhere safe.
4. The Wave number owners pay to (Orange Money is optional: leave it unset to hide it).

## 1. Supabase
1. Link and push the schema (structure only — **never** `seed.sql` or `pnpm db:photos` in production):
   ```bash
   pnpm supabase login
   pnpm supabase link --project-ref <project-ref>
   pnpm supabase db push --remote   # applies supabase/migrations/* online (without --remote it targets the LOCAL database)
   ```
2. Dashboard → **Authentication**:
   - **Allow new users to sign up: OFF** (only the admin creates owners).
   - Providers → Email: enabled, **Confirm email: OFF**. Phone provider: disabled (phones are logins with a password, no SMS is ever sent).
   - URL configuration → Site URL `https://tablimo.com`.
3. Storage: the `menu-images` bucket is created by the migrations (public, 1-year cache headers).
4. Nightly jobs (pg_cron, created by the migrations): subscriptions expire at 00:15 UTC, old statistics are purged at 00:45 UTC.
5. **Your admin account** (you choose username + password, typed hidden, never shared):
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service key> pnpm admin:create
   ```
   Sign in at `https://tablimo.com/admin/connexion`.
6. When restaurants pay: switch to **Pro** (daily backups) and keep the **spend cap** on.

## 2. Cloudflare
1. Create the cache resources once, then put the D1 id into `wrangler.jsonc` (`REPLACE_WITH_D1_ID`):
   ```bash
   pnpm exec wrangler login
   pnpm exec wrangler r2 bucket create tablimo-next-cache
   pnpm exec wrangler d1 create tablimo-tag-cache
   ```
2. Runtime secrets:
   ```bash
   pnpm exec wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   pnpm exec wrangler secret put REVALIDATE_SECRET        # any long random string
   ```
3. Build-time public values in `.env.production` (not committed):
   ```
   NEXT_PUBLIC_SITE_URL=https://tablimo.com
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   NEXT_PUBLIC_SUPPORT_WHATSAPP=+2250748462058
   NEXT_PUBLIC_PAYMENT_WAVE=+225…
   NEXT_PUBLIC_PAYMENT_ORANGE_MONEY=                       # optional, leave empty if you have no Orange Money
   NEXT_PUBLIC_IMAGE_BASE_URL=https://img.tablimo.com     # see §3
   NEXT_PUBLIC_SENTRY_DSN=                                # optional, see §4
   ```
4. Deploy (stop `pnpm dev` first — the build writes the same `.next` folder): `pnpm cf:deploy`.
5. Workers → tablimo → Settings → Domains: add `tablimo.com` and `www.tablimo.com`.
6. Local check of the production bundle on the Workers runtime: `pnpm cf:preview` (port 8787, uses `.dev.vars`).

## 3. Images through Cloudflare (keeps Supabase traffic near zero)
Create `img.tablimo.com` as a proxied route to `<project-ref>.supabase.co/storage/v1/object/public/menu-images`
and set `NEXT_PUBLIC_IMAGE_BASE_URL=https://img.tablimo.com`. Photos are already resized on upload (400/800/1200 px WebP).

## 4. Monitoring (free)
Sentry project (platform "JavaScript") → copy the DSN into `NEXT_PUBLIC_SENTRY_DSN`. Browser, server and action errors are reported.

## 5. Checks after deploy
- `/`, `/en`, `/ar`, `/admin/connexion`, `/connexion` load; `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest` respond.
- Create a restaurant in `/admin`, record a payment, put it online: `/{slug}` shows it; a second load is served from cache (`x-nextjs-cache: HIT`).
- Change a price as the owner: the public menu updates on the next load.
- Print one QR stand and scan it with two different phones.
