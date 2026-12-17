# Deployment

Bursary is one Next.js app (`apps/web`) over one Postgres database, plus two
scheduled jobs that run in GitHub Actions. This guide describes what a
deployment has to provide; it deliberately names no hosting vendor, because the
product runs on any host that satisfies the requirements below.

> The repository is public. Never commit `.env`, a connection string, a secret or
> a local absolute path. `pnpm prepush:check` refuses them.

## What a deployment needs

- **Node.js >= 22** and **pnpm 11.9.0** (pinned through `packageManager`).
- **Postgres with `pg_trgm` and `vector`.** Neon is the development database; a
  managed Postgres with both extensions works the same way.
- **A public HTTPS origin.** Better Auth trusts exactly this origin, so every
  link, cookie and CORS decision follows it.
- Optional: a **Resend** account and a verified sender address for real email.

## Environment variables

Set these in the host's own secret store for both the build and the runtime.

| Variable | Required | Read at | Meaning |
|---|---|---|---|
| `DATABASE_URL` | yes | runtime | Postgres connection string, `sslmode=require` for a managed host |
| `NEXT_PUBLIC_SITE_URL` | yes | build | Public origin, no path (for example `https://bursary.example`) |
| `BETTER_AUTH_SECRET` | yes | runtime | 32+ random characters; sessions do not survive a restart without it |
| `RESEND_API_KEY` | optional | runtime | With `MAIL_FROM`; both or neither |
| `MAIL_FROM` | optional | runtime | Sender address verified in Resend |
| `HSTS_PRELOAD` | optional | build | `true` only once the domain is permanently HTTPS |

Notes:

- `NEXT_PUBLIC_SITE_URL` is inlined into the client bundle, so **changing it needs
  a rebuild**, not a restart. `site.ts` falls back to `http://localhost:3000`
  when it is unset; `pnpm deploy:check` reports that fallback as a problem.
- `BETTER_AUTH_SECRET` absent makes Better Auth derive a per-process secret, which
  signs every user out on each restart. Generate one with
  `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
- `HSTS_PRELOAD` only takes effect together with an `https` origin. The
  `Strict-Transport-Security` header is sent without `preload` until then, because
  the preload list is effectively irreversible (D054).
- `RESEND_API_KEY` and `MAIL_FROM` together select the Resend transport (see
  [Mail](#mail-optional)). Without both, a digest or reminder is recorded and
  written to the server log by a redacted console transport; nothing else
  changes. `pnpm deploy:check` refuses a half-set pair.

## Build and run

Check the environment first. It names a missing or malformed value without
printing any value, and exits non-zero. It reads the process environment, so a
local `.env` file is not consulted (export the values, or run it in the host's
environment):

```bash
pnpm deploy:check
```

Then build and start:

```bash
pnpm install --frozen-lockfile
pnpm db:migrate          # apply packages/db/migrations
pnpm db:seed:taxonomy    # countries, disciplines, institutions
pnpm db:seed:scholarships
pnpm build               # packages, then the web app
pnpm start               # next start on the host's port
```

The build reads `NEXT_PUBLIC_SITE_URL` and `HSTS_PRELOAD`; the server reads
`DATABASE_URL`, `BETTER_AUTH_SECRET` and the mail credentials. A build does not
need a database: every page that reads one is dynamic and the sitemap is
`force-dynamic`, so the build stays offline-safe.

## Database

- `pnpm db:migrate` applies the committed migrations. `pnpm db:reset` drops and
  recreates a development database and is destructive; never point it at
  production.
- The taxonomy and the hand-verified scholarship seed are idempotent upserts.
- The pipeline adds live records beside the seed: rows written by the scheduled
  job carry a `source_id`, seed rows do not.
- `pnpm db:ping` verifies connectivity and both extensions without printing the
  connection string.

## Mail (optional)

Deadline reminders and weekly digests use one mail interface
(`apps/web/src/mail/mailer.ts`). It has two transports and picks one from the
environment:

- **Resend** when both `RESEND_API_KEY` and `MAIL_FROM` are set. Create a
  Resend account, verify the domain or sender address you name in `MAIL_FROM`,
  and create an API key for `RESEND_API_KEY`. The sender must be verified in
  Resend, or the API refuses the message. Resend is called over `fetch`, so no
  extra package is installed and the key is never logged.
- **Console** when both are blank (the default for a local clone). It writes
  `[mail:console] to=<redacted> subject=…` to the server log and never the
  message body. The tracker and `/filters` tell the reader when this transport
  is active; it is not an email. A row processed by the console transport is
  marked sent only after the log line was written.

Set both variables in the web service's runtime environment and add the same
pair as GitHub repository secrets so the daily `alerts` job in
`.github/workflows/cron.yml` can send real reminders and digests. Leave both
unset together; a single value is reported by `pnpm deploy:check` as a problem.
Changing the mail pair needs only a restart, not a rebuild.

Transport failures stay retryable: a non-2xx response from Resend throws
`Resend answered <status>`, a digest deletes its pending row so the next run
tries again, and a reminder stays `scheduled`. Email verification and password
reset are not wired to this transport yet; only reminders and digests send
mail.

## Scheduled jobs

`.github/workflows/cron.yml` runs daily at `17 5 * * *` and by hand
(`workflow_dispatch`). It needs, on the repository that holds the deployment:

| Name | Kind | Used by |
|---|---|---|
| `DATABASE_URL` | secret | both jobs |
| `NEXT_PUBLIC_SITE_URL` | variable | alerts (links in mail) |
| `RESEND_API_KEY` | optional secret | alerts |
| `MAIL_FROM` | optional secret | alerts |

The `pipeline` job registers the approved sources, crawls them with stored
validators, writes verification events, verified scholarships, review items and
rollover; the `alerts` job delivers due reminders and weekly digests. A manual run
of the pipeline accepts `--today <YYYY-MM-DD>` to override the rollover day:

```bash
pnpm job:pipeline --json --today 2026-01-01
```

A fork or clone can dispatch the workflow only after configuring its own secrets.
The `DATABASE_URL` holder is the trust boundary for the pipeline and the review
CLI.

## Headers, caching and rendering

- Every document carries a per-request nonce Content-Security-Policy issued by
  `apps/web/proxy.ts`. Because the root layout reads `headers()` for that nonce,
  every HTML route renders dynamically; static assets and `robots.txt` stay
  static. A CDN may cache the sitemap for an hour and an Open Graph card for a day,
  as their own headers state.
- Static security headers (`X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`,
  `Strict-Transport-Security`) are set in `apps/web/next.config.ts`.
- Mutating JSON routes require a same-origin `Origin` header and cap a body at
  16 KiB. A non-browser caller must send `Origin` explicitly.

## Health checks

After a deploy, confirm:

- `GET /` answers 200 with the catalogue count and a nonce in
  `Content-Security-Policy`.
- `GET /robots.txt` answers 200 and names the sitemap.
- `GET /sitemap.xml` answers 200 `application/xml` with the live awards.
- `GET /s/[slug]` for a known slug answers 200; an unknown slug answers 404.
- Sign-up and sign-in work on the origin you set in `NEXT_PUBLIC_SITE_URL`.
- `pnpm db:ping` passes from a shell that holds the deployment environment.

## Known deployment limits

- **Shared rate limits.** Fixed-window counters live in Postgres (`rate_limits`,
  `src/http/rate-limit.ts`): 120 requests/min per account on the JSON API, 60/min
  per account on server actions and 30/min per client address on auth POSTs. The
  counters are shared across instances and restarts, and an expired bucket resets
  on its next request; unused rows are not pruned automatically. If the store
  cannot be reached, requests fail closed (the API/auth answer 500 and server
  actions ask the visitor to try again) rather than running unlimited.
- **Client address.** The auth budget keys on `X-Forwarded-For` / `X-Real-IP`; a
  host that sets neither collapses every visitor into one bucket, and a NAT shares
  the budget.
- **No email verification or password reset.** Sign-up does not prove ownership of
  the address. Those flows need their own templates, links and tests.
- **Account cascade.** Deleting a row from `user` removes its profile,
  applications (with tasks, notes and reminders), saved filters (with digests),
  notifications and saved scholarships through the foreign keys added in migration
  `0003`.
- **Mail is one transport, chosen at runtime.** Without both `RESEND_API_KEY`
  and `MAIL_FROM`, the console transport records the attempt and writes a
  redacted line to the server log; it is not an email. With both set, Resend
  sends the message. There is no bounce, unsubscribe or attempt counter yet,
  and the transport is used only for reminders and weekly digests.
- **Reminder batch.** The alerts job stops at 50 due reminders per run, and there
  is no bounce, unsubscribe or attempt counter yet.
- **`style-src 'unsafe-inline'`** is deliberate, because Next and React write
  style attributes. Tightening it needs hashes and a fresh audit.
