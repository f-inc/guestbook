# Shared Guestbook components

Guestbook publishes reusable frontend and backend artifacts for any application.
The public repository does not know who consumes them and requires no access to
consumer repositories, deployment environments or databases. Each application
owns its authentication, authorization, routing, configuration and release process.

## Packages and adapters

`@finc/guestbook-frontend` contains the workspace, requests, merge station,
API-key management, documentation views, panels and pure helpers. Supply a request
transport, route base, browser-storage namespace, portal container, optional
branding, notification/settings slots and request-acknowledgement callback.
No host credential is bundled. Host requests strip standalone service keys.
Existing standalone routes and shared-key authentication remain supported.

`@finc/guestbook-backend` builds the canonical handlers with explicit environment
and request-lifecycle adapters, plus a separate generated Prisma client. Hosts
retain authorization and worker ownership. Webhook receivers and supervised
workers remain separate. Existing dispatch functions and database model contracts
remain compatible. Native failures never replay uncertain writes through another
backend. Preserve handoff gates, private responses and read-only enforcement.

Older hosts without live notification support use bounded indexed refreshes,
without recurring provider scans. Browser preferences and merge outboxes retain
host namespaces. Keep host boundaries keyed to the authenticated account.

## Build and verify

Use npm and the repository lockfile:

```sh
npm ci --ignore-scripts
npx prisma generate
npm test
npm run build:packages
npm run test:packages
npx tsc --noEmit --incremental false
```

Client generation does not modify a database. Write-capable tests must provision
and verify a disposable database before any writes. Never apply schema pushes or
migrations to an application database as part of package installation or release.

## Public releases

`npm run release:packages` requires clean, committed source and creates two
archives plus `guestbook-release.json`. The manifest records the full source
commit, protocol version, model and SQL migration fingerprints, package identities
and checksums. Generated clients omit local build paths and environment files.
A release ID is immutable; existing artifacts cannot be overwritten with different
bytes. Development `--allow-dirty` artifacts cannot be propagated by CI.

The main-branch workflow verifies before publishing a revision-tagged GitHub
release. It uses only this repository's normal GitHub Actions token. Public
artifacts can be downloaded by any consumer. Publication neither contacts nor
updates applications using Guestbook.

## Consumer-owned updates

Consumers may watch public releases, poll from their own CI, or adopt versions
manually. All repository names, credentials, dependency-update PRs, consumer
registries, deployment requirements and rollback policy belong to the consumers.
The public release process never requires their configuration or credentials.

After downloading a release, a consumer can use the generic updater:

```sh
node /path/to/guestbook/scripts/packages/update-consumer.mjs \
  --release /path/to/downloaded-release --workspace /path/to/application \
  --package frontend --manifests package.json
```

Use `--package backend` and the application's manifest list for backend adoption.
The updater verifies source provenance, immutable archive paths, package metadata
and checksums before mutation. It uses the consumer's pinned pnpm version with
lifecycle scripts disabled, preserves private configuration, and rolls back failed
lockfile updates. Keep previous pinned artifacts for rollback.

First adoption and changed database-contract fingerprints require review.
Applications decide whether compatible updates may auto-merge after their checks.
Database changes always need separate production authorization. Deploy backend
changes before dependent frontend updates when required, using the application's
own release guards.

The generic rollout checker accepts an external, consumer-owned registry:

```sh
node scripts/packages/rollout-status.mjs /path/to/guestbook-release.json \
  /path/to/private-consumer-registry.json
```

Configure repository and probe variables privately. Backend probes verify the
loaded source header; frontend probes verify the loaded package marker.
Reachability, an open PR or a matching primary-branch receipt does not establish
production adoption. Probe responses and credentials are never printed or saved.

## Neutral application defaults and compatibility

Protocol 2 removes host-specific request bridges and renames the generic aggregate
endpoints to /api/v1/analytics/open-events and /api/v1/analytics/open-events-funnel.
Older applications must retain any legacy aliases in their own adapters before
adopting this protocol. Earlier immutable releases remain available for rollback.

The request inbox accepts host-provided requests.endpoint, summary and renderDetail
callbacks. Organizational answer schemas, icons and approval/rejection templates
belong to the host; statusDefaultMessage supplies optional event-specific copy.
No external request provider or outgoing decision copy is configured by default.

Configure PUBLIC_SITE_URL for public links, OPEN_EVENT_PHRASE and OPEN_EVENT_LABEL
for the indexed event category, and REPORTING_TIME_ZONE for reporting (UTC by
default). Set FUNNEL_HISTORY_START_DATE only after verifying indexed historical
coverage; pass matching remains unavailable without that boundary. Recipient HMAC
domains can be configured independently with RECIPIENT_EMAIL_DOMAIN and
RECIPIENT_NAME_DOMAIN. These settings never contain database or provider secrets.
