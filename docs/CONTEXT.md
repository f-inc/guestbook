# Guestbook architecture

Guestbook is an independent event-operations application and reusable package
suite. It indexes provider events and attendees, preserves local notes and tags,
and exposes permission-scoped, bounded integration APIs. The public application
has no knowledge of consuming organizations or their repositories.

The Next.js app lives in app/. Reusable views live in packages/frontend/src;
packages/backend builds canonical handlers with explicit host configuration and
request lifecycle adapters. Hosts own authentication, request providers,
organization-specific copy, deployment settings and update policy.

Luma remains authoritative for provider events and registrations. Indexed reads
must disclose coverage, preserve scopes and return private/no-store responses.
Webhook projection and workers retain their explicit handoff and writer gates.
Never use a production database for tests or apply migrations during packaging.

See SHARED_COMPONENTS.md, WEBHOOKS.md and EVENT_METRICS.md for contracts. Public
release workflows verify and publish immutable artifacts. Consumers independently
pull releases and retain all private configuration in their own repositories.
