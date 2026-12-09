# Guestbook frontend

The shared React workspace, request inbox and merge station are exported as
`GuestbookWorkspace`, `GuestbookRequests` and `GuestbookMerge`. Import
`@finc/guestbook-frontend/styles.css` once in the host layout.

Wrap the views in `GuestbookProvider` and supply a `host` adapter with a request
function, route base and storage namespace. Requests use logical `/api/...` paths;
the host owns bearer authentication and server authorization. Standalone shared-key
credentials are stripped before invoking a host transport. Without an adapter,
existing standalone unlock, route, session and merge-outbox behavior is retained.

Optional notification, settings and access-gate slots preserve host UI. The
`onRequestSeen` adapter is invoked only for the selected, loaded event request in
a visible document. Errors remain visible and retryable. Pending jobs retain their
original request closure. Use a provider keyed to the authenticated account.

The package uses the host's React instance and scopes its CSS to
`.guestbook-surface`. Provide `portalContainer` so dialogs and menus retain the
host's style scope. Image resolver URLs use the configured route base and the
host's existing authenticated image transport.
