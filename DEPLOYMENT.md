# Deployment Instructions

## Vercel static deployment

This repository deploys as a static arcade plus Vercel serverless functions. It
does not use a framework: `vercel.json` runs `node scripts/build-vercel.mjs`,
which regenerates the sitemap and copies browser files into `dist/`. API
sources remain at the repository root for Vercel's function builder. Development
tools, tests, source maps and Go/Windows server files are excluded from static
output. New game directories are discovered automatically. The public changelog
and Sprint Board markdown remain available because the site links to them.

Validate the output with `node --test tests/vercel-output.test.mjs` and
`node scripts/build-vercel.mjs`. Preview a deployment before promoting changes
to the output rules, including static game routes and API functions.

The live Vercel project is `pingpong` (`prj_Bu7jleLq986MNDdpIc7Vzq9u2rj2`),
which owns `games.aiandsons.io` and `cadesgames.aiandsons.io`. The separate
`games.aiandsons.io` Vercel project is a duplicate; keep its Ignored Build Step
set to `exit 0` (Don't build anything) to avoid retaining two builds per commit.
Review deployment retention separately; shorter retention removes older rollback
history and is subject to Vercel's protected-deployment exceptions.

## Project shape

```text
/
|- index.html                 # Launcher, missions, discovery, profile
|- <game-slug>/index.html     # Self-contained game shells
|- shop.html                  # Cosmetics and premium inventory
|- teacher/                   # Classroom mode pages
|- ops/feedback/              # Feedback triage UI
|- api/                       # Vercel functions and routers
|- src/                       # Shared browser modules and metadata
|- assets/og/                 # Per-game share cards
`- vercel.json                # Rewrites, headers, and static hosting config
```

`v2-server/` and `clubpenguin-world/` include separate Go server code and are
not deployed by the static Vercel site unless their own deployment instructions
are followed.

## Routing model

- The launcher lives at `/`.
- Standard games live in `<slug>/index.html` and are linked as `/<slug>` from
  `src/meta/games.js`.
- Existing `vercel.json` rewrites keep legacy clean URLs and aliases working,
  including `/pingpong` -> `/pong/index.html`.
- API clean URLs are rewritten into router functions, for example
  `/api/stripe/:route` -> `/api/billing?route=:route`,
  `/api/social/:route` -> `/api/social?route=:route`, and
  `/api/discovery/events` -> `/api/social?route=discovery-events`.
- Share landing routes use `/challenge/:id`, `/race/:code`, and `/g/:slug`.

For normal new game folders, update `src/meta/games.js`, run the generated
asset/metadata commands, and avoid adding a `vercel.json` route unless the URL
is an alias or does not match the folder path. `npm run game:preflight` checks
that registered game folders, discovery metadata, sitemap entries, OG cards,
and clean-URL cache headers are in sync.

## Sitemap generation and serving

`sitemap.xml` is a tracked artifact and a deploy-time generated file. The
source of truth is `src/meta/games.js` plus the static page list in
`scripts/generate-sitemap.mjs`.

Generation contract:

- `npm run seo` runs `scripts/generate-sitemap.mjs`, SEO injection, and
  discovery metadata generation for catalog changes.
- Vercel also runs `node scripts/generate-sitemap.mjs` through
  `vercel.json`'s `buildCommand` so deploys recover from a stale or missing
  committed `sitemap.xml`.
- Existing `<lastmod>` dates are preserved when routes stay present. New game
  routes use `contentContract.releasedAt` when available, then fall back to the
  source file modification date.
- Game URLs are normalized to clean routes without a trailing slash.
  `/clubpenguin-world/public` is published as `/clubpenguin-world`.

Serving contract:

- `/sitemap.xml` is served from the static output root, not an API route.
- `vercel.json` gives `/sitemap.xml` an explicit
  `Content-Type: application/xml; charset=utf-8` header and one-hour public
  cache headers.
- `robots.txt` points crawlers to
  `https://games.aiandsons.io/sitemap.xml`.

Validation and recovery:

- Run `npm run test:telemetry` to include the sitemap integration tests that
  verify builder output and committed registry coverage.
- Run `npm run game:preflight` after adding a game; it fails if
  `sitemap.xml` is missing any registered game route.
- Run `npm run test:production-maintenance` for production, or
  `node scripts/qa/production-maintenance-smoke.mjs --base-url <deployment-url>`
  for another deployment, to confirm `/sitemap.xml` is XML and includes the
  newest game route.
- If production serves HTML, a 404, or a stale route list for `/sitemap.xml`,
  inspect `vercel.json` before adding rewrites: the expected fix is usually to
  keep the static file in the output root, preserve the `/sitemap.xml` header
  rule, and rerun `npm run seo` or trigger a deploy build.

## Cache and security headers

The header rules in `vercel.json` intentionally split static asset caching from
runtime shells:

- `/api/(.*)` is `private, no-store` and disables Vercel CDN caching.
- `/(.*)` defaults to one-hour public caching and carries common security
  headers, including `X-Content-Type-Options`, `X-Frame-Options`,
  `Strict-Transport-Security`, and the site CSP.
- `/`, `/:slug`, `/:slug/`, and `/:slug/index.html` are
  `public, max-age=0, must-revalidate` so launcher and game shell updates are
  visible immediately.
- `/src/(.*)` and selected runtime assets such as `audioagar/game.js` also use
  no-cache headers because games import shared browser modules directly.

Pitfall: Vercel matches header `source` values against the request URL before
rewrites. Keep the clean-URL `/:slug` and `/:slug/` rules when changing headers;
an `/:slug/index.html` rule alone does not cover user traffic to `/<slug>`.

## Environment variables

The static shell can load without backend credentials, but production account,
feedback, billing, and cloud-save features depend on the Firebase, Stripe, and
app-session variables listed in the [maintainer guide](docs/MAINTAINER_GUIDE.md#firebase-backend-configuration).

Notable groups:

- Firebase Admin and client config for auth, Firestore, and Storage.
- Stripe price/webhook/admin variables for checkout, portal, webhooks, and
  reconcile jobs.
- `APP_SESSION_SECRET` for signed app sessions.
- Optional Slack/Linear variables for feedback and CI notifications.

## Versioning

- `package.json` and `version.json` both currently use the runtime version.
- `package-lock.json` keeps the package and root-package versions in sync.
- The homepage fetches `version.json` and displays the version badge.
- Normal version bumps are generated by weekly release automation. See
  [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) for the synchronized file set,
  validation, and policy gate.

## Local smoke test

Serve the repository root statically:

```bash
python -m http.server 4173
```

Then open:

```text
http://127.0.0.1:4173
```

Useful checks before or after deployment:

- `npm run maintenance:validate`
- `npm run game:preflight`
- `npm run test:qa`
- `npm run test:launch-readiness-smoke`

For a specific changed game, verify both `/<slug>` and `/<slug>/` load, shared
widgets initialize, and any score, feedback, challenge, or shop cosmetic wiring
matches the relevant smoke test in `scripts/qa/`.

