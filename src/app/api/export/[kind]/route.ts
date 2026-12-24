import {
  buildExport,
  exportKinds,
} from "@/features/data-transfer/export-service";
import { getProfile } from "@/features/settings/service";
import { isWithinLimit } from "@/lib/actions/rate-limit";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { getDayInTimeZone } from "@/lib/utils/dates";

/** Downloads the signed-in user's own records as a CSV file. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/export/[kind]">,
) {
  const user = await getCurrentUser();
  if (!user) return new Response("Log in to export.", { status: 401 });

  const { kind: requested } = await params;
  const kind = exportKinds.find((option) => option === requested);
  if (!kind) return new Response("Not found.", { status: 404 });

  const db = getDb();
  if (!(await isWithinLimit(db, user.id, "transfer"))) {
    return new Response("Too many downloads. Try again in a minute.", {
      status: 429,
      headers: { "Retry-After": "60" },
    });
  }
  const { timeZone } = await getProfile(db, user.id);
  const today = getDayInTimeZone(timeZone, new Date());
  return new Response(await buildExport(db, user.id, kind, timeZone), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="recalliq-${kind}-${today}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
