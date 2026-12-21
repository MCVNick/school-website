# Mr. McQueen's Classroom Website

A fast classroom site for Mr. McQueen's 6th grade class at [Juniper Basin Elementary](https://juniperbasin.alpineschools.org/). The frontend is Vite + React + TypeScript. The API and static files are served by a Cloudflare Worker with Static Assets.

This project uses Nick's **self-hosted PostgreSQL** database on `cluster-one` through Cloudflare Hyperdrive. It does **not** use Cloudflare D1 or R2.

Until `cluster-one` is restored, the Worker still deploys. Public API routes return HTTP 200 with empty lists (`dbConnected: false`) so the site loads with friendly empty states.

## Features

- Home page with announcements, the Juniper Basin parent Google Calendar, assignments, and the class schedule
- Searchable resources that merge Postgres `resource_cards` with opt-in school tools from `https://static.nicholasmcqueen.com/sites.json` (`school === true` only)
- PDF viewer for `https://pdf.nicholasmcqueen.com/<name>`
- About, Philosophy of Education, and Contact pages with Nick's original bio, photo, email, and Google Voice number
- `/admin` CRUD dashboard intended to sit behind Cloudflare Zero Trust Access
- Light/dark mode that follows `prefers-color-scheme` and can be toggled in the navbar

## Local development

```bash
npm ci
cp .dev.vars.example .dev.vars
npm run dev
```

- Vite: [http://localhost:5173](http://localhost:5173)
- Worker API: [http://127.0.0.1:8787](http://127.0.0.1:8787)

Vite proxies `/api/*` to Wrangler. Local `/admin` requests are allowed without Cloudflare Access.

Optional: put a Postgres URL in `.dev.vars` if you want to exercise the API before Hyperdrive exists:

```bash
DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/DBNAME
```

Apply the schema with:

```bash
psql "$DATABASE_URL" -f sql/schema.sql
```

The schema keeps the original `announcements`, `assignments`, and `resource_cards` tables and adds optional `site_settings` for the editable calendar embed URL.

## Production build

```bash
npm ci
npm run build
npx tsc --noEmit
npx wrangler deploy
```

`npm run build` typechecks the app and Worker, then writes the SPA to `dist/`. Keep `package-lock.json` committed so Cloudflare Workers Builds can run `npm ci`.

### Cloudflare Workers Builds

Connect this repository to a Worker named `school-website` (the name must match `wrangler.jsonc`):

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Do not add D1 or R2 bindings.

## Connect PostgreSQL with Hyperdrive

Leave the Hyperdrive block in `wrangler.jsonc` commented out until `cluster-one` is reachable from Cloudflare. `npx wrangler deploy` succeeds without it.

1. Restore PostgreSQL on `cluster-one` and make it reachable from Cloudflare (Cloudflare Tunnel is a common option for a private server).
2. Create a Hyperdrive config. Do not commit the connection string:

   ```bash
   npx wrangler hyperdrive create school-website-db \
     --connection-string="postgres://USER:PASSWORD@HOST:5432/DBNAME"
   ```

3. Uncomment the `hyperdrive` block in `wrangler.jsonc` and paste the Hyperdrive ID.
4. Apply `sql/schema.sql` if the tables are not already present.
5. Redeploy with `npx wrangler deploy`.

The Worker connects with `pg` using:

```ts
env.HYPERDRIVE?.connectionString || env.DATABASE_URL
```

`DATABASE_URL` can be stored as a Wrangler secret if you need a temporary fallback:

```bash
npx wrangler secret put DATABASE_URL
```

Hyperdrive is the recommended production path.

## Protect `/admin` with Cloudflare Access

The Worker checks `Cf-Access-Authenticated-User-Email` on `/api/admin/*`. Local development bypasses that check on localhost.

1. In the Cloudflare dashboard, open **Zero Trust** and create an Access application.
2. Protect the classroom hostname paths `/admin*` and `/api/admin*`.
3. Add an Allow policy for Nick's email address.
4. Confirm unauthenticated requests to `/api/admin/status` return 401 after Access is enabled.

Keep `ADMIN_DEV_BYPASS` set to `"false"` in `wrangler.jsonc` for production.

## Static classroom tools

The resources page loads school tools through `/api/static-sites`, which fetches `STATIC_SITES_FEED_URL` (default `https://static.nicholasmcqueen.com/sites.json`). The browser can also use `VITE_STATIC_SITES_FEED_URL` as a fallback. Only entries with `"school": true` are shown. Non-school sites such as Fruit of the Spirit stay off this website.

Legacy activity URLs redirect to the static host:

- `/resource/general/MagicEightBall` → `https://static.nicholasmcqueen.com/sites/tools/magic-eight-ball/`
- `/resource/6/Math/6.NS.1/Lesson10Session4` → `https://static.nicholasmcqueen.com/sites/math-tools/lesson-10-session-4/`

## Contact

Parents should email [nickmcqueen@alpinedistrict.org](mailto:nickmcqueen@alpinedistrict.org). They can also use TalkingPoints or Nick's Google Voice number listed on the Contact page.
