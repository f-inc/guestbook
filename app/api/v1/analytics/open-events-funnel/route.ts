import { handoffHandler } from "../../../luma/database-handoff";
import { openEventsFunnel } from "./handler";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handlePOST(request: Request) {
  return openEventsFunnel(request);
}

export const POST = handoffHandler(handlePOST);
