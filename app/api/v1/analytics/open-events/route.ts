import { handoffHandler } from "../../../luma/database-handoff";
import { openEventsAnalytics } from "./handler";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handleGET(request: Request) { return openEventsAnalytics(request); }

async function handlePOST(request: Request) { return openEventsAnalytics(request); }

export const GET = handoffHandler(handleGET);

export const POST = handoffHandler(handlePOST);
