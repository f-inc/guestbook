# Shared Guestbook components

Guestbook is the canonical implementation. Campus consumes versioned frontend and
backend artifacts; it owns its authorization, route adapters and staff identities.
The standalone Next application retains its existing URLs and shared-key login.

## Reconciled behavior

The source baseline includes the completed metrics, newcomer, recipient-matching,
webhook, private-schema and database-handoff work. Earlier uncommitted copies of
that work are superseded by the reviewed main-branch implementations. The managed
preview launcher remains available. Reusable Campus improvements now live here:
event-aware decision messages, bounded event-directory pages, settings deep links,
and precise timestamps. Automatic labels use No Show and Never Show with unchanged
rule keys, thresholds and assignment identities.

The frontend package contains the workspace, requests, merge station, API-key
management, documentation view, panels and pure helpers. Legacy app import paths
remain adapters to those sources. The package accepts a request transport, route
base, browser-storage namespace, portal container, notification/settings slots,
and an optional visible-request acknowledgement callback. No host bearer token or
shared service credential is bundled into the package. Host requests never receive
a standalone Guestbook key. Campus-specific imports and global styles stay outside
the package. Without a host adapter, standalone behavior remains available.

The backend package exposes the existing dispatch functions and method inventory,
plus a separate generated Prisma client. Its build transforms framework-specific
background tasks and configuration access while keeping canonical handler logic.
It does not own webhook receivers or supervised workers. Campus's old workspace
package name remains a compatibility entrypoint; its retained historical snapshot
is inactive product code and must not be edited to implement new behavior.

## Backwards compatibility

- Existing standalone URLs, integration API scopes and shared-key authentication
  remain supported. No database migration is required for this package extraction.
- Existing Campus routes, capabilities, integration-admin restrictions and
  per-account request receipts remain owned and enforced by Campus.
- Host session responses advertise whether a valid session notification URL is
  configured. Older backends and installations without that connection use bounded
  indexed refreshes. They do not trigger recurring provider scans.
- A live-enabled Campus installation supplies the existing session-capable
  notification connection through `GUESTBOOK_NATIVE_DB_NOTIFY_URL`, with its existing
  CA setting if needed. Transaction-pooler connections cannot serve LISTEN/NOTIFY.
- Native failures never fall back to another backend. Request cancellation,
  streaming backpressure, database handoff gates, private/no-store responses,
  worker ownership and database-enforced read-only previews are retained.
- Browser preferences and merge outboxes keep their existing host namespaces.
  Key the host boundary to the authenticated account and preserve pending-job
  request closures.

## Build and verify

Use the repository's npm lockfile:

```sh
npm ci --ignore-scripts
npx prisma generate
npm test
npm run build:packages
npm run test:packages
npx tsc --noEmit --incremental false
```

Prisma generation creates client code only. Never use schema push against an
application database as part of package installation or release. Database tests
must provision and verify a disposable cluster before any writes.

## Versioned release and propagation

`npm run release:packages` requires a clean committed tree. It creates two tarballs
and a manifest recording the source commit, ABI version, schema fingerprint,
package identities and SHA-256 checksums. The database contract fingerprint also
includes canonical SQL migrations so a function-only migration cannot bypass review. Generated clients contain no local build
paths. Packages contain only an explicit distribution allowlist. A release ID is
immutable; artifacts with the same ID cannot be replaced with different bytes.

The main-branch workflow verifies before publishing a revision-tagged release. It
notifies the backend first. Once backend adoption merges, its dependent-update
workflow dispatches the frontend with that exact commit. The frontend verifies
the matching backend receipt and advances its existing deployment requirement.
Configure the private `GUESTBOOK_CONSUMER_TOKEN` using an existing repository-scoped
release credential, and the backend/frontend consumer repository variables named
in `scripts/packages/consumers.json`. Consumer workflows also require
`GUESTBOOK_SOURCE_REPOSITORY`. Keep these deployment-specific values in repository
settings rather than reusable source. Cross-repository dispatch cannot use the
source repository's default token to access other private repositories.

Consumers run the canonical updater, preserving host adapters and private settings:

```sh
node scripts/guestbook/update-consumer.mjs --release /path/to/downloaded-release \
  --workspace . --package frontend
```

The backend supplies its package-manifest list as registered in the consumer
registry. Updates use each consumer's pinned pnpm version and native shared store,
with lifecycle scripts disabled. Package metadata, archive paths and checksums are
validated before mutation; failed lockfile updates restore the previous manifests.
Previous pinned artifacts remain available for rollback.

Compatible update PRs can opt into required-check-based auto-merge through
`GUESTBOOK_AUTO_MERGE`. First adoption and changed schema fingerprints always require
manual review. Schema changes are never automatically applied by this pipeline.
Deployments continue through each consumer's existing staging and production
workflows; publishing an artifact or opening a PR is not a verified rollout.

Deploy the backend before the frontend when required. Preserve the frontend's
existing backend-commit release requirement. The backend exposes package/source
headers and the frontend boundary exposes equivalent data attributes so a rollout
can verify actual loaded versions. Keep a rollout open until every registered
consumer is verified. Roll back code/artifact pins through normal releases; once
new data has been written, never restore old database routing as a shortcut.


Use `node scripts/packages/rollout-status.mjs /path/to/guestbook-release.json` to
inspect adoption and production separately. Configure each registry probe URL and,
when needed, its private JSON header setting in runtime configuration. Backend
probes read a permitted Guestbook response's source header; frontend probes check
the authenticated page's loaded package marker. Reachability, an open PR, or a
matching primary-branch receipt alone never counts as a completed rollout. Probe
responses and credentials are not printed or persisted.
