# Tablimo — digital menu platform for restaurants — project brief for Claude Code

Read this file fully before every task. It is the source of truth for scope and rules.
If something here is unclear or conflicts with a request, ask the owner (Youssef) before acting.
The product name is **Tablimo** (domain: tablimo.com, menus live at `tablimo.com/{restaurant-slug}`). Keep the name and domain in one config value so they can be changed in one place.

## 1. What we are building

A **multi-restaurant (multi-tenant) digital menu platform** for restaurants, maquis, cafés, bars and lounges in Abidjan, Côte d'Ivoire.

- **Diners** scan a QR code on the table (or open a shared link) and instantly see the restaurant's menu in their phone browser. **No app to install, no sign-in, ever.** The full menu is always visible.
- **Restaurant owners/managers** manage their menu from their phone: dishes, photos, prices, categories, availability, menu of the day, hours.
- **The platform owner (super-admin)** manages all restaurants, plans and subscriptions from one admin panel.

It must work for **thousands of restaurants** and **heavy scan traffic** while keeping hosting costs very low.

## 2. Product principles (UI/UX is a top priority)

- **Modern, clean, fast, very easy to use.** It should feel like a polished consumer product, not a template.
- **Diner menu:** loads fast even on slow 3G and cheap Android phones. Big photos, clear prices, easy category navigation (sticky category bar), search, clear "unavailable" state. Beautiful by default, with the restaurant's logo, cover photo and accent colour.
- **Owner dashboard:** designed for a busy owner on a phone, in French, with no training. Changing a price or hiding a dish must take seconds. One clear action per screen.
- **French first** (Côte d'Ivoire). English as a second language for menus (owner can add English names/descriptions; diner can switch FR/EN).
- **Currency: FCFA**, formatted like `6 000 FCFA`. Phone numbers in Ivorian format (+225).
- Accessible: good contrast, large touch targets, works with large text, visible focus states.
- Respect "reduce motion". Motion should be subtle and purposeful.

## 3. Features (v1 scope)

### 3.1 Public diner menu (per restaurant)
- URL per restaurant: `/{restaurant-slug}` (structure ready for custom subdomains later).
- Optional per-table / per-zone QR variants (`?t=12`) for analytics only — no table ordering.
- Header: logo, cover photo, name, open/closed status from opening hours, address with "Open in Maps", phone (tap to call).
- Categories → dishes: name, description, price, photo, tags (e.g. spicy, vegetarian), variants/options with prices (e.g. small/large), "unavailable today".
- **Menu of the day / specials** section at the top when set.
- **"Order on WhatsApp"** button (per dish and/or a simple selection list): opens WhatsApp to the restaurant's number with a pre-filled French message listing the chosen dishes and quantities. No payment, no backend order processing in v1.
- Language switch FR / EN (if translations exist).
- Share button (native share / copy link).
- Footer: "Menu créé avec Tablimo" + link to the signup page (hidden on paid plans).
- SEO-friendly (restaurant name, dishes) and good Open Graph previews when shared on WhatsApp.

### 3.2 Restaurant owner dashboard (mobile-first web app, installable as PWA)
- Sign in with phone number or email + password (decided by the owner on 2026-11-29: no paid SMS/e-mail provider at launch). Forgotten password: WhatsApp support, admin resets it. SMS codes can be added later.
- No self-sign-up (decided by the owner on 2026-11-30): restaurants send their name + restaurant name by WhatsApp (+225 07 48 46 20 58) from the website; after a call/meeting and payment, the platform admin creates the restaurant. The owner then completes logo, cover, accent colour, address, hours and WhatsApp number in settings.
- The platform admin builds and publishes menus (only the admin can put a menu online; enforced in the database) and sends the owner their sign-in details by WhatsApp. The owner can then edit the menu. Menu colours: main colour plus optional custom background.
- Menu editor: categories (reorder by drag), dishes (add/edit/duplicate/delete, reorder), photos (upload from phone camera; auto-compress and crop), variants/options, tags, availability toggle (one tap), translations.
- **Quick actions**: "change a price", "mark sold out", "set menu of the day" reachable in ≤ 2 taps from the home screen.
- Import help: upload a photo/PDF of the existing paper menu so the owner (or our team) can transcribe it faster (v1 can be manual; design the flow so AI extraction can be added later).
- QR codes: generate the restaurant QR (and per-table variants), download as print-ready PDF table stands (A6/A5 templates with logo and "Scannez pour voir le menu").
- Simple stats: menu views per day/week, most viewed dishes, WhatsApp button taps, views per table/zone.
- No team feature (decided by the owner on 2026-11-30): one owner account per restaurant; only the platform admin grants or transfers access.
- Multiple branches per restaurant (same menu or per-branch overrides) — model it now even if the UI is basic.

### 3.3 Super-admin panel (platform owner)
- List/search all restaurants, see status, plan, last activity, views.
- Create a restaurant on behalf of an owner (we often do the setup in person) and transfer ownership.
- Plans and subscriptions: Free / Paid (names and limits configurable, not hard-coded). v1 payment is **manual** (owner pays by Wave/Orange Money, admin marks the subscription paid with an expiry date). Design the data model so automated mobile-money billing can be added later.
- Feature flags per plan (e.g. remove footer branding, number of photos, stats history length, multiple branches).
- Impersonate a restaurant dashboard for support (logged and audited).

### Explicitly NOT in v1
- No table ordering, no cart checkout, no in-app payments, no delivery.
- No native mobile app (the PWA is enough for v1; a React Native owner app may come later and should be able to reuse the same API).

## 4. Architecture guidance (you decide the details — explain your choices first)

Before writing code, **propose the stack and architecture in a short plan** (with reasons, expected monthly cost at 100 / 1,000 / 10,000 restaurants, and how it scales) and wait for approval.

Requirements and constraints:
- **Multi-tenancy done right:** every row belongs to a restaurant; strict isolation enforced at the database level (e.g. Postgres Row Level Security) and covered by automated tests. A user must never see or edit another restaurant's data.
- **Public menu pages must be cheap and fast at scale:** serve them from a CDN/edge cache (static generation or cache with on-demand revalidation when the owner edits the menu). A menu view should normally NOT hit the database.
- **Images are the main cost and speed factor:** compress and resize on upload, serve modern formats (WebP/AVIF) at several sizes through a CDN, lazy-load. Target a first-view page weight well under 500 KB on mobile.
- **Analytics must not be expensive:** collect views/taps with a lightweight beacon, aggregate (e.g. daily counters), don't store one heavy row per view forever.
- Prefer managed services with generous free tiers and predictable pricing. Avoid anything that costs per request in a way that explodes with scan traffic.
- Suggested starting point (change it if you have a better reason): a TypeScript full-stack web framework with server rendering and edge caching (e.g. Next.js), Postgres via Supabase (auth, RLS, storage), image CDN, deployed on Vercel/Netlify or similar. Keep business logic in a clean API layer so a future mobile app can reuse it.
- Clean, typed code (TypeScript strict), database migrations in the repo, seed data for 3 demo restaurants (a maquis, a Lebanese restaurant, a café) with realistic Ivorian dishes and FCFA prices.
- Environment variables for all secrets; never commit secrets.

## 5. Design system

- Build a small design system first (colours, type scale, spacing, radius, Button, Input, Card, Sheet/Modal, Toggle, Tabs, Toast, EmptyState, Skeleton) and use only these components.
- Diner menu theme adapts to each restaurant's accent colour and logo, while keeping contrast accessible.
- Use one modern sans-serif family with a clear scale. Photos do the heavy lifting; UI stays calm.
- Every screen needs: loading (skeletons), empty, error and offline states.
- Review screenshots on a real phone-size viewport (360×800) after building each screen.

## 6. Quality and working rules

- Work in small steps. After each step: run it, test it, commit with a clear message, then stop and summarise what changed.
- Write tests for tenant isolation, permissions, menu editing and cache invalidation.
- Performance budget for the diner menu: fast first view on a throttled "Slow 3G" profile; Lighthouse mobile performance and accessibility ≥ 90.
- Ask before adding paid services or large dependencies.
- Log errors to a monitoring service (free tier) from day one.

## 7. Build order

1. Propose architecture + data model + cost estimate (section 4). Wait for approval.
2. Project setup, design system, CI, environments.
3. Database schema, RLS policies, auth (phone/email + password), roles, tenant-isolation tests.
4. Public diner menu (read from seed data), with caching and image pipeline. Polish UI/UX until it looks excellent on a phone.
5. Owner dashboard: onboarding + menu editor + quick actions + photos.
6. Menu of the day, opening hours / open-closed status, WhatsApp order button.
7. QR generator + printable PDF table stands.
8. Stats (views, top dishes, WhatsApp taps).
9. Super-admin panel: restaurants, plans, manual subscriptions, feature flags, impersonation.
10. Branches.
11. PWA install, offline states, SEO/Open Graph, monitoring, final performance and accessibility pass.
