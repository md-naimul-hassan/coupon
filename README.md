# Coupon Code

Coupons for domains, hosting and VPNs, live at [coupon.xpart.top](https://coupon.xpart.top): a public site where visitors find and copy working codes, and an admin panel where editors manage them. Built with Next.js 16 (App Router, Cache Components), PostgreSQL, Prisma 7, Tailwind CSS 4 and TypeScript.

Brand name, domain and tagline live in `src/lib/site.ts`. Colours are CSS variables at the top of `src/app/globals.css` (blue primary `#2563eb`, white background, light theme only); components use only those tokens.

## Run it locally

Postgres is not part of this project's Docker setup. Use any Postgres 13+ (local install, or hosted) and put its URL in `DATABASE_URL`.

```bash
cp .env.example .env     # then set PORT, DATABASE_URL and ADMIN_PASSWORD (12+ characters)
npm install
npm run db:setup               # apply migrations, load the sample catalogue and admin account
npm run dev                    # listens on PORT from .env (default 3002)
```

Open http://localhost:$PORT for the site and http://localhost:$PORT/admin for the admin panel. Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` (or `.env.local`).

## Run it in Docker

The image holds the Next.js app only (standalone output, Node 24); Postgres runs elsewhere. Settings come from `.env`. A `localhost` database address in `DATABASE_URL` is pointed at this machine (`host.docker.internal`) automatically, so the same `.env` works for `npm run dev` and Docker. Apply migrations first with `npm run db:deploy`.

```bash
docker build --secret id=_env,src=.env -t coupon-app .             # build (needs the database: pages are prerendered)
docker run -d --name coupon-app --env-file .env -p 3002:3002 coupon-app
```

Keep `-p` in step with `PORT` in `.env`. Or do both with Compose: `docker compose up -d --build` (container `coupon-code`; also `npm run docker:up`, `docker:logs`, `docker:down`). Use one or the other, since both publish the same port. To stop and remove a plain `docker run` container: `docker rm -f coupon-app`.

The image reports its health from `GET /api/health` (200 when the server and database are up, 503 when the database is unreachable); `docker ps` shows it as `healthy` or `unhealthy`.

### Deploy on Render (Docker)

1. Add a **Secret File** named `.env` to the service (Environment tab) with `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `NEXT_PUBLIC_SITE_URL`. The build mounts it as the `_env` secret. Also set the same values as environment variables for run time.
2. `DATABASE_URL` must be a database Render can reach (Render Postgres, Neon, Supabase…), not `localhost`. Apply migrations to it once with `npm run db:deploy`.
3. Render sets `PORT` itself. Set the Health Check Path to `/api/health`.

| Script | What it does |
|---|---|
| `npm run dev` / `start` | Development server / production server, on `PORT` from `.env` (or `.env.local`) |
| `npm run docker:up` / `docker:down` / `docker:logs` | Build and start, stop, or follow the app container |
| `npm run db:setup` | Apply migrations and seed (the database must already exist) |
| `npm run db:migrate` | Create and apply a migration after changing `prisma/schema.prisma` (development) |
| `npm run db:deploy` | Apply pending migrations (CI and production) |
| `npm run db:seed` | Upsert the sample catalogue and create or update the admin account |
| `npm run db:studio` | Browse the data in Prisma Studio |
| `npm run typecheck` / `lint` | TypeScript and ESLint |
| `npm run build` | Generate the Prisma client, then build. The database must be reachable, because category and provider pages are prerendered. |

Environment variables (see `.env.example`):

- `PORT` (optional, default 3002): port for `npm run dev`, `npm start` and the Docker container.
- `DATABASE_URL` (required): Postgres 13+ that allows `CREATE EXTENSION fuzzystrmatch`. Neon, Supabase, RDS and Cloud SQL all do.
- `DATABASE_POOL_MAX` (optional, default 10): connections per server process. Lower it on serverless hosts.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`: read only by `npm run db:seed` to create the first admin. Running the seed again resets that account's password.
- `NEXT_PUBLIC_SITE_URL`: the public origin, used for canonical URLs, the sitemap and Open Graph tags. Defaults to `https://coupon.xpart.top`; set it to `http://localhost:3000` if you want local canonical links.

## Public site

| Route | Page |
|---|---|
| `/` | Featured, trending and ending-soon coupons, categories and popular providers |
| `/coupons/[category]` | Domains, hosting or VPN coupons, with filters, sort and pagination |
| `/providers`, `/providers/[slug]` | All providers; one provider's live and expired coupons |
| `/coupon/[slug]` | One coupon, with terms and related deals |
| `/search?q=` | Search across providers, coupon titles, descriptions and codes |
| `/go/[id]` | Counts the click, then redirects to the deal link (`nofollow sponsored`) |
| `/sitemap.xml`, `/robots.txt` | Generated from the database |

Filters live in the URL (`category`, `provider`, `type`, `min`, `verified`, `sort`, `page`), so every filtered view can be linked and indexed. The old `/store/[slug]` URLs redirect to `/providers/[slug]`.

A coupon shows as **Verified** or **Not verified yet**, and as **Expired** from the day after its end date, or when an editor marks it expired. Expired coupons appear only on provider pages, under their own heading. Inactive coupons and coupons from inactive providers are never shown.

## Admin panel

Everything under `/admin` requires a signed-in user.

| Route | What it's for |
|---|---|
| `/admin` | Live, verified, expired and click totals; coupons ending this week; coupons past their end date that are still marked active |
| `/admin/coupons` | Search and filter by status, category, provider and flag. Toggle verified, featured and trending; activate, deactivate or expire; bulk actions |
| `/admin/coupons/new`, `/admin/coupons/edit/[id]` | The coupon form, with a live preview of how the discount will read |
| `/admin/providers`, `/admin/providers/new`, `/admin/providers/edit/[id]` | Providers, their categories, links, logo and search aliases |
| `/admin/categories`, `/admin/categories/new`, `/admin/categories/edit/[id]` | Categories and their page copy |

Every change takes effect on the public site immediately: server actions call `updateTag("catalog")`, which invalidates all cached catalogue pages.

### Authentication

- Passwords are hashed with scrypt (`src/lib/auth/password.ts`).
- Sessions are rows in `sessions`. The `couponcode_admin` cookie holds a random token; the database stores only its SHA-256 hash, so a leaked table can't be used to sign in. The cookie is httpOnly and SameSite=Lax, Secure in production, and lasts 7 days.
- `src/proxy.ts` sends visitors without a session cookie to `/admin/login` before any page renders. Every admin page, data loader and server action also checks the session against the database (`requireUser` in `src/lib/auth/dal.ts`), so the proxy is never the only check.
- Sign-in is limited to 5 failed attempts per email and 20 per IP address in 15 minutes.
- Roles: `ADMIN` can do everything. `EDITOR` can do everything except delete providers and categories.

## Code map

```
prisma/
  schema.prisma          models, enums, indexes, unique constraints
  migrations/            SQL, including CHECK constraints and the search functions
  seed.ts                sample catalogue (fictional providers) and the admin account
src/
  proxy.ts               admin route protection
  app/(site)/            public pages
  app/admin/             login, plus the panel under (panel)/
  app/go/[id]/           click tracking and redirect
  lib/catalog/           read side: Prisma queries, mapping and cached entry points
  lib/search/            search SQL, URL params and cached entry points
  lib/admin/             validation (Zod), server actions and admin data loaders
  lib/auth/              passwords, sessions, the data access layer
  components/            coupon ticket, copy button, filters, admin forms
```

### Data model

- `Category` and `Provider` are linked many-to-many: where a provider is listed.
- `Coupon` belongs to one provider and one category. A coupon code is unique per provider.
- Discounts are typed: `PERCENTAGE`, `FIXED_AMOUNT`, `SPECIAL_PRICE`, `FREE_MONTHS` or `FREEBIE`, with an optional billing period (“$2.99 a month”). The site shows only the current promotional offer.
- The database rejects bad rows on its own, not only through the app:
  - malformed slugs
  - non-http(s) links, and logos that aren't https
  - percentages outside 1–100
  - negative amounts
  - a freebie coupon without a label

### Search

`prisma/migrations/*_search_functions` defines `search_token_score()`. It scores each query word against normalised provider names, aliases, coupon titles, codes and descriptions. Matches rank in this order:

1. exact
2. prefix
3. joined-words prefix
4. word prefix
5. substring
6. typo-tolerant prefix

Every word must match. The normalised columns are written by `src/lib/catalog/derive.ts`, so any new write path (a feed import, say) must use those helpers too. The research behind the design is in [docs/search-research.md](docs/search-research.md).

Ranking scans the matching rows on every query, which stays fast up to tens of thousands of coupons. Past that, add a `pg_trgm` index or move to a search service; only `src/lib/search/repository.ts` needs to change.
# coupon
