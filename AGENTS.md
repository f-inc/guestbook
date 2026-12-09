# AGENTS.md

## Database Safety

- The local application may connect to the production database. Running on localhost does not mean the database is isolated. Treat the configured database as production unless verified otherwise.
- Before direct database edits, migrations, schema pushes, backfills, or write-capable tests, verify the target database and the scope of the changes without exposing connection strings or credentials.
- Be extremely careful with production or unverified databases. Prefer read-only inspection and mocks or an explicitly isolated test database. Do not assume test writes are safe merely because they are intended to roll back.
- Prepare and review migrations locally before applying them. Obtain explicit authorization for applying changes to a production or unverified database; a request to implement a feature is not by itself authorization to modify production data or schema. For authorized changes, use bounded operations and an appropriate backup or recovery plan.

## Luma Debugging

- For guest-loading issues, check `.debug/luma-api.log` first. The UI and API responses include a `requestId`; search that ID in the log.
- Use `tail -f .debug/luma-api.log` while selecting events or guests, clicking `Refresh guests`, `Refresh activity`, `Refresh Luma`, or running `/api/luma/sync`.
- The log is redacted by design. Do not add logs for `LUMA_API_KEY`, authorization headers, raw invite recipient lists, or full contact datasets.
- Guest loading, trace scans, and DB sync should stay bounded and explicit: no contacts/list calls and no automatic full-calendar guest scans outside the `/api/luma/sync` job limits.
- The Luma activity index is Prisma-backed. Check `prisma/schema.prisma` before changing indexed event/person/guest activity fields.

## Local development ports

- The development server for **guestbook** uses **http://localhost:3030**.
- Run `npm run dev` in the normal checkout; its development script sets port **3030** explicitly. Do not use localhost:3000 or silently increment ports.
- Reuse an existing server for this checkout. If the assigned port is occupied by an unrelated process, inspect ownership rather than stopping another project's server.
- Port changes must update the development script, README, environment examples, and local integration/callback URLs together. Keep real credentials in ignored local environment files; never commit them or change production URLs for local development.

### Event metrics

Staff Event metrics uses Guestbook’s read-only indexed aggregate API, not the host application
calendar or live guest scans. Preserve scoped event access, complete-index disclosures,
configured reporting dates, filter-bound drilldowns and private/no-store responses. Missing counts
and capacities are unavailable. Deploy Guestbook and backend first. See docs/EVENT_METRICS.md.

The IRL configured Open Events funnel follows unique non-configured Open Events event attendees in the selected period, including returning visitors, through later configured Open Events attendance. Use private recipient matching for approved Guest Pass ownership within that exact cohort. Preserve indexed coverage and historical cutoff disclosures.

configured Open Events Guest Pass conversion supports explicitly authorized server-only
recipient matching: accept per-request HMAC email tokens, keep exact alias joining
inside Guestbook and return counts only. Preserve event-key scoping, chronology,
bounded payload/history reads, and no token/identity logging or persistence.

configured Open Events recipient matching may fall back from email to an unambiguous normalized full name, using rotating domain-separated HMAC tokens. Preserve email priority, unique recipient/name ownership, timestamped check-ins and milestone chronology. Reject ambiguous, fuzzy and first-name-only matches; never persist identity links from this read.

IRL funnel Guest Pass conversion accepts the same bounded private recipient tokens as configured Open Events metrics. Match only valid, chronological check-ins inside the in-period non-Open-Events attendee cohort after all nested stages and filters; never reuse the independent configured Open Events total. History before the configured verified-history start and missing matching stay unavailable. Aggregate responses never export private memberships or tokens.

IRL Guest Pass means approved pass ownership among the already-narrowed checked-in people, including confirmed incoming recipients. Do not add host application-start or pass-issuance timing restrictions at this final stage. Keep earlier funnel stages unchanged.

IRL event-visitor cohort includes every unique non-configured Open Events attendee in the selected period, including returning visitors. Filters apply to the qualifying visit. Do not require first-ever visits or signup after the visit: allow advance registration for later configured Open Events events. The actual later configured Open Events check-in is decisive. Legacy firstVisit fields represent event visitors; keep chart, API and drilldowns aligned.

configured Open Events New overlays and recipient subsets mean no earlier recorded event check-in, not no earlier invitation or registration. Preserve attendance-based native Guestbook drilldowns.

### host application database namespace

The shared host application destination uses the private `guestbook` schema while retaining
existing table names and IDs. Keep `schema=guestbook` consistent on all application
and worker database URLs; the notification connection must reach the same database.
The destination schema is owned by host application Supabase migrations. Never schema-push
this project into the shared database. Keep the original database authoritative
until concurrent changes are reconciled and the receiver, projection worker and
all other writers switch together. See docs/WEBHOOKS.md.

All API handlers and provider job cycles participate in the optional database
handoff gate. Keep new entry points wrapped; detached jobs require a fresh scope.
Never retry provider callbacks because a gate/database transaction failed.
The source capture/fence and destination activation provenance are part of the
cutover contract; see docs/WEBHOOKS.md.

## Canonical shared components

Guestbook owns the reusable frontend and backend. `packages/frontend/src` contains
client views; existing `app` pages are backwards-compatible adapters. The backend
package builds the canonical `app/api` handlers with explicit host environment and
request-lifecycle adapters. Keep shared behavior here, including fixes first found
in a consuming application. Each host owns authentication, permission checks, request
read receipts, routing and deployment settings.

Use `npm run build:packages` and `npm run test:packages`. Release only committed,
clean source through `npm run release:packages`; local `--allow-dirty` artifacts are
for testing and must never be propagated by CI. Consumer updates verify immutable
artifacts, update pinned lockfiles without lifecycle scripts, and preserve private
configuration. Schema changes require explicit review and production authorization.
Never copy a stale embedded snapshot over canonical handlers or replay uncertain
writes through another backend. Keep existing app routes, exported dispatch APIs,
rule keys and database model contracts compatible during this transition.

The public repository must not register consuming applications, dispatch their
workflows, or hold credentials granting access to them. Publish verified public
artifacts only. Consumers independently discover, validate and adopt releases
inside their own repositories, including all deployment ordering and private
configuration. Keep consumer registries and rollout settings outside this repo.
