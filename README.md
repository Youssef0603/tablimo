# Tablimo

Digital menu platform for restaurants in Abidjan. See `CLAUDE.md` for the product brief.

## Stack
Next.js 15 (App Router, TypeScript strict) · Tailwind v4 design tokens · Supabase (Postgres + RLS, Auth, Storage) · Vitest · Playwright · planned hosting: Cloudflare Workers (OpenNext) + R2.

## Getting started
```bash
pnpm install
pnpm db:start            # local Supabase in Docker (applies migrations + seed)
cp .env.example .env.local   # fill from `pnpm supabase status`
pnpm dev                 # http://localhost:3000
```

## Scripts
| | |
|---|---|
| `pnpm test` | unit tests |
| `pnpm test:integration` | DB tests (tenant isolation, permissions) — needs local Supabase |
| `pnpm screenshots` | 360×800 screenshots into `test-results/screens` (needs `pnpm build`) |
| `pnpm db:reset` | re-apply migrations + seed |
| `pnpm lint` / `pnpm typecheck` | static checks |
