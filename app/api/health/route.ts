import { getDatabase } from "@/features/shared/server/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Usado pelo HEALTHCHECK do Docker e por monitores externos. */
export function GET() {
  try {
    getDatabase().prepare("select 1").get();

    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "error" }, { status: 503 });
  }
}
