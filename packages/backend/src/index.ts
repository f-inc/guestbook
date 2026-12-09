import { guestbookBackendRelease } from './release';
export { guestbookBackendRelease } from './release';
import {
  withDatabaseHandoff,
  disconnectDatabaseHandoff,
  handoffEnabled,
  verifyDatabaseHandoffDestination,
} from '../../../app/api/luma/database-handoff';
import * as liveChanges from '../../../app/api/luma/changes/route';
import * as route0 from '../../../app/api/session/route';
import { sourcePrisma, disconnectDatabaseClients } from '../../../app/api/luma/db';
import * as metricEvents from '../../../app/api/v1/analytics/events/route';
import * as openCampus from '../../../app/api/v1/analytics/open-campus/route';
import * as openCampusFunnel from '../../../app/api/v1/analytics/open-campus-funnel/route';

import * as route1 from '../../../app/api/metrics/route';

import * as route2 from '../../../app/api/luma/route';

import * as route3 from '../../../app/api/luma/connection/route';

import * as route4 from '../../../app/api/luma/sync/route';

import * as route5 from '../../../app/api/luma/avatar/route';

import * as route6 from '../../../app/api/events/directory/route';

import * as route7 from '../../../app/api/search/people/route';

import * as route8 from '../../../app/api/people/phone/route';

import * as route9 from '../../../app/api/people/merge/route';

import * as route10 from '../../../app/api/notes/route';

import * as route11 from '../../../app/api/tags/route';

import * as route12 from '../../../app/api/tags/auto/route';

import * as route13 from '../../../app/api/tags/bulk-email/route';

import * as route14 from '../../../app/api/supertags/route';

import * as route15 from '../../../app/api/audience/bootstrap/route';

import * as route16 from '../../../app/api/audience/events/route';

import * as route17 from '../../../app/api/audience/tags/route';

import * as route18 from '../../../app/api/audience/resolve/route';

import * as route19 from '../../../app/api/invitation-tracking/route';

import * as route20 from '../../../app/api/email-verification/route';

import * as route21 from '../../../app/api/email-removal/route';

import * as route22 from '../../../app/api/campus/form-submissions/route';

import * as route23 from '../../../app/api/campus/company-icon/route';

import * as route24 from '../../../app/api/admin/api-keys/route';

import { guestbookEnvironment } from './runtime/environment';
import { withBackgroundTasks } from './runtime/background';
import { guestbookReadOnly } from './runtime/read-only';
import { lumaApiKeys, lumaSessionTokens } from '../../../app/api/luma/api-keys';

type Handler = (request: Request) => Response | Promise<Response>;
const routes: Record<string, Partial<Record<string, Handler>>> = {
  session: { GET: route0.GET },
  'luma/changes': { GET: liveChanges.GET },
  metrics: { GET: route1.GET },
  luma: { GET: route2.GET, POST: route2.POST },
  'luma/connection': { GET: route3.GET },
  'luma/sync': { GET: route4.GET, POST: route4.POST },
  'luma/avatar': { GET: route5.GET },
  'events/directory': { GET: route6.GET },
  'search/people': { GET: route7.GET },
  'people/phone': { PATCH: route8.PATCH },
  'people/merge': { GET: route9.GET, POST: route9.POST, DELETE: route9.DELETE },
  notes: { GET: route10.GET, POST: route10.POST, PATCH: route10.PATCH, DELETE: route10.DELETE },
  tags: { GET: route11.GET, POST: route11.POST, PUT: route11.PUT, PATCH: route11.PATCH },
  'tags/auto': { GET: route12.GET, POST: route12.POST },
  'tags/bulk-email': { POST: route13.POST },
  supertags: { GET: route14.GET, PUT: route14.PUT },
  'audience/bootstrap': { GET: route15.GET },
  'audience/events': { GET: route16.GET },
  'audience/tags': { GET: route17.GET },
  'audience/resolve': { POST: route18.POST },
  'invitation-tracking': { GET: route19.GET, POST: route19.POST },
  'email-verification': { GET: route20.GET, POST: route20.POST },
  'email-removal': { GET: route21.GET, POST: route21.POST },
  'campus/form-submissions': { GET: route22.GET },
  'campus/company-icon': { GET: route23.GET },
  'admin/api-keys': { GET: route24.GET, POST: route24.POST, DELETE: route24.DELETE },
};

export const guestbookNativeMethods: Record<string, readonly string[]> = Object.fromEntries(
  Object.entries(routes).map(([name, handlers]) => [name, Object.keys(handlers)]),
);

export function validateGuestbookConfiguration(): void {
  const url = new URL(guestbookEnvironment.DB_URL ?? '');
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !url.hostname ||
    !url.pathname.slice(1)
  )
    throw Error('Configure a separate Guestbook database.');
  if (!guestbookEnvironment.GUESTBOOK_KEY) throw Error('Configure Guestbook workspace access.');
  if (!['human', 'legacy'].includes(guestbookEnvironment.GUESTBOOK_IDENTITY_MODE ?? ''))
    throw Error('Configure the existing Guestbook identity mode explicitly.');
  if (!guestbookReadOnly() && !lumaApiKeys().length && !lumaSessionTokens().length)
    throw Error('Configure the existing Guestbook provider credentials before native activation.');
}

async function verifyReadOnlyDatabase(): Promise<void> {
  if (!guestbookReadOnly()) return;
  const result = await sourcePrisma().$queryRaw<
    Array<{ transaction_read_only: string }>
  >`SHOW transaction_read_only`;
  if (result[0]?.transaction_read_only !== 'on')
    throw Error('Read-only Guestbook preview requires database-enforced read-only connections.');
}

/** CLI/tests shutdown only; request handlers retain their bounded connection pool. */
export async function closeGuestbookDatabase(): Promise<void> {
  await Promise.all([disconnectDatabaseClients(), disconnectDatabaseHandoff()]);
}

const integrations: Record<string, Partial<Record<string, Handler>>> = {
  'v1/analytics/events': { GET: metricEvents.GET },
  'v1/analytics/open-campus': { GET: openCampus.GET, POST: openCampus.POST },
  'v1/analytics/open-campus-funnel': { POST: openCampusFunnel.POST },
};

/** Existing integration-key scopes/event restrictions remain enforced by the source handlers. */
export async function dispatchGuestbookIntegrationRequest(request: Request): Promise<Response> {
  return withDatabaseHandoff(() => dispatchGuestbookIntegrationScoped(request)).then(withReleaseHeaders);
}
async function dispatchGuestbookIntegrationScoped(request: Request): Promise<Response> {
  validateGuestbookConfiguration();
  await verifyReadOnlyDatabase();
  request.signal.throwIfAborted();
  const pathname = new URL(request.url).pathname;
  const path = pathname.startsWith('/api/') ? pathname.slice(5) : '';
  if (!Object.hasOwn(integrations, path))
    return Response.json({ error: 'Unknown Guestbook integration.' }, { status: 404 });
  if (!Object.hasOwn(integrations[path]!, request.method))
    return Response.json({ error: 'Guestbook method not allowed.' }, { status: 405 });
  return integrations[path]![request.method]!(request);
}

/** Internal request adapter only; the Campus API owns user authentication/capabilities. */
export async function dispatchGuestbookRequest(
  request: Request,
  options: { waitUntil: (task: Promise<unknown>) => void },
): Promise<Response> {
  return withDatabaseHandoff(() => dispatchGuestbookScoped(request, options)).then(withReleaseHeaders);
}
async function dispatchGuestbookScoped(
  request: Request,
  options: { waitUntil: (task: Promise<unknown>) => void },
): Promise<Response> {
  validateGuestbookConfiguration();
  request.signal.throwIfAborted();
  const url = new URL(request.url);
  const path = url.pathname.startsWith('/api/') ? url.pathname.slice(5) : '';
  if (!Object.hasOwn(routes, path))
    return Response.json({ error: 'Guestbook operation not found.' }, { status: 404 });
  if (!Object.hasOwn(routes[path]!, request.method))
    return Response.json(
      { error: 'Guestbook method not allowed.' },
      { status: 405, headers: { Allow: guestbookNativeMethods[path]!.join(', ') } },
    );
  const handler = routes[path]![request.method]!;
  // The ordinary authenticated UI handshake must prove the staged destination
  // before an operator publishes routing; it must not depend on browser tokens
  // being copied into a separate diagnostic request.
  if (path === 'session' && handoffEnabled()) await verifyDatabaseHandoffDestination();
  if (guestbookReadOnly()) {
    const refresh =
      path === 'luma' &&
      (['refresh', 'refresh_all', 'refresh_events'].some(
        (key) => url.searchParams.get(key) === '1',
      ) ||
        url.searchParams.get('source') === 'live');
    if (
      (request.method !== 'GET' && !(path === 'audience/resolve' && request.method === 'POST')) ||
      refresh
    )
      return Response.json({ error: 'This Guestbook preview is read-only.' }, { status: 403 });
    await verifyReadOnlyDatabase();
  }
  if (path === 'campus/form-submissions') {
    if (
      url.searchParams.getAll('formKey').length !== 1 ||
      url.searchParams.get('formKey') !== 'event-request'
    )
      return Response.json(
        { error: 'Only event requests are available in Guestbook.' },
        { status: 400 },
      );
    const origin = new URL(guestbookEnvironment.CAMPUS_API_URL ?? '');
    const local =
      process.env.NODE_ENV === 'development' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) &&
      origin.protocol === 'http:';
    if (
      (!local && origin.protocol !== 'https:') ||
      origin.username ||
      origin.password ||
      origin.pathname !== '/' ||
      origin.search ||
      origin.hash
    )
      throw Error('Configure the trusted Campus integration origin.');
  }
  return withBackgroundTasks(async () => handler(request), options.waitUntil);
}

function withReleaseHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set('x-guestbook-version', guestbookBackendRelease.version);
  headers.set('x-guestbook-source', guestbookBackendRelease.sourceCommit);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
