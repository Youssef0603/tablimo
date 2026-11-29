# Tablimo

Digital menu platform for restaurants, maquis, cafés and lounges in Abidjan. Product brief: `CLAUDE.md`. Deployment: `DEPLOY.md`.

## Stack
Next.js 15 (App Router, TypeScript strict) · Tailwind v4 design tokens · Supabase (Postgres + RLS, Auth, Storage, pg_cron) ·
Cloudflare Workers via OpenNext (R2 page cache, D1 tag cache) · Vitest · Playwright.

## Run locally
Requirements: Node 24 (`nvm use`), pnpm 10, Docker.
```bash
pnpm install
pnpm db:start                 # local Supabase in Docker: migrations + demo seed
# .env.local: copy .env.example and fill from `pnpm supabase status`
pnpm dev                      # http://localhost:3000
```

### Demo accounts (local only)
Sign in at `/connexion`. E-mail codes arrive in Mailpit: http://127.0.0.1:54324

| Who | Sign in with | Access |
|---|---|---|
| Platform admin | admin@tablimo.test | `/admin` + every restaurant (support mode) |
| Owner, maquis (free plan) | awa@tablimo.test | Chez Tantie Awa |
| Owner, Lebanese (Pro plan) | karim@tablimo.test | Le Cèdre (table QR, 2 branches) |
| Owner, café (free plan) | marie@tablimo.test | Café du Plateau |
| Editor | koffi@tablimo.test | Chez Tantie Awa (menu only) |
| New user | phone 07 00 00 00 01, code 123456 | onboarding |

Public menus: `/chez-tantie-awa`, `/le-cedre?t=T1`, `/cafe-du-plateau`.

## Scripts
| | |
|---|---|
| `pnpm test` | unit tests |
| `pnpm test:integration` | DB tests: tenant isolation, permissions, actions, cache invalidation (local Supabase) |
| `pnpm build && pnpm test:e2e` | phone-size end-to-end tests + screenshots in `test-results/screens` |
| `pnpm db:reset` | re-apply migrations + seed |
| `pnpm db:types` | regenerate `src/server/db/database.types.ts` |
| `pnpm cf:preview` / `pnpm cf:deploy` | Cloudflare Workers build, local preview / deploy |

## Layout
- `src/app/[slug]` — public diner menu (static, edge-cached, invalidated by tag)
- `src/app/dashboard` — owner PWA · `src/app/admin` — super-admin
- `src/server/actions` — API layer (server actions; reusable by a future mobile app) · `src/server/services` — domain services
- `supabase/migrations` — schema, RLS, RPCs · `supabase/seed.sql` — 3 demo restaurants
