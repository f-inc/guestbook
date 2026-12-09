import { eventDirectoryPage } from "./pagination";
import { handoffHandler } from "../../luma/database-handoff";
import { hasLumaDb, listIndexedEventDirectory } from "../../luma/db";
import { requireGuestbookKey } from "../../session-auth";

type HttpError = Error & { status?: number };

export const runtime = "nodejs";

async function handleGET(request: Request) {
  try {
    requireGuestbookKey(request);
    if (!hasLumaDb()) {
      return Response.json({ error: "The event directory requires DB_URL." }, { status: 503 });
    }
    let page: ReturnType<typeof eventDirectoryPage>;
    try { page = eventDirectoryPage(new URL(request.url).searchParams); }
    catch { return Response.json({ error: "Invalid event directory page." }, { status: 400 }); }
    if (!page) return Response.json(await listIndexedEventDirectory());
    return Response.json({ ...(await listIndexedEventDirectory(page)), paged: true, offset: page.offset });
  } catch (error) {
    const httpError = error as HttpError;
    return Response.json(
      { error: httpError.status ? httpError.message : "Unable to load the event directory." },
      { status: httpError.status || 500 },
    );
  }
}

export const GET = handoffHandler(handleGET);
