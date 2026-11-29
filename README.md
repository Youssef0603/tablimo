# Tablimo

Digital menu platform for restaurants, maquis, cafés and lounges in Abidjan. Product brief: `CLAUDE.md`. Deployment: `DEPLOY.md`.

## Stack
Next.js 15 (App Router, TypeScript strict) · Tailwind v4 design tokens · Supabase (Postgres + RLS, Auth, Storage, pg_cron) ·
Cloudflare Workers via OpenNext (R2 page cache, D1 tag cache) · Vitest · Playwright.

## Run locally
Requirements: Node 24 (`nvm use`), pnpm 10, Docker.
```bash
pnpm install
pnpm db:start                 # local Supabase in Docker
pnpm db:reset                 # migrations + demo seed + demo photos
# .env.local: copy .env.example and fill from `pnpm supabase status`
pnpm dev                      # http://localhost:3000
```

### Demo accounts (local only) — password `tablimo-demo`
Sign in at `/connexion` (phone or e-mail + password; no SMS or e-mail is ever sent).

| Who | Sign in with | Access |
|---|---|---|
| Platform admin | admin@tablimo.test | `/admin` + every restaurant (support mode) |
| Owner, maquis (Essentiel, paid) | phone **07 07 11 22 33** | Chez Tantie Awa |
| Owner, Lebanese (Pro plan, dark theme) | karim@tablimo.test | Le Cèdre (table QR, 2 branches) |
| Owner, café (Essentiel, expires in 4 days) | marie@tablimo.test | Café du Plateau |
| Editor | koffi@tablimo.test | Chez Tantie Awa (menu only) |
| New owner | « Créer un compte » | onboarding → menu offline until a payment is recorded in /admin |

Public menus: `/chez-tantie-awa`, `/le-cedre?t=T1`, `/cafe-du-plateau` (add `?lang=ar` or `?lang=en`).

### Languages
- **Menus:** French, English, Arabic (right-to-left). Each restaurant enters its own translations; a language appears in the menu's switcher once the menu has it.
- **Owner side** (dashboard, sign-in, onboarding) and **landing** (`/` and `/ar`): French and Arabic. Strings live in `src/i18n/dict/*.ts` (`ar` is typed against `fr`; unit tests fail if a key or a server message is untranslated).
- Admin panel: French only (internal).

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
