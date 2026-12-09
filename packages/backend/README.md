# Guestbook backend

This package builds Guestbook's canonical handlers with a separate Prisma client.
It exports the existing `dispatchGuestbookRequest`, `dispatchGuestbookIntegrationRequest`,
`guestbookNativeMethods`, and `closeGuestbookDatabase` contracts.

The embedding application must authenticate and authorize callers before dispatch.
It must pass the existing server-only workspace key in the internal request.
Webhook receivers and supervised workers retain their existing ownership.

Existing Campus configuration remains supported: `GUESTBOOK_DATABASE_URL`,
optional `GUESTBOOK_DATABASE_RUNTIME_URL`, `GUESTBOOK_WORKSPACE_KEY`, and
`GUESTBOOK_NATIVE_<standalone setting>`. Ordinary application database settings
are never used as a fallback. Schema selection, identity mode, handoff gates,
provider settings and database-enforced read-only checks are preserved.

Generate and pack through the repository's release script. The artifact includes
its generated client and native/Linux engines; installation does not migrate a
database or run lifecycle scripts. Keep the previous pinned artifact for rollback.
