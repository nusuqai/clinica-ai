import { getHostClinic } from "@/lib/auth";
import { PREVIEW_COOKIE } from "@/server/services/liveSite";
import { getDraftByKey } from "@/server/services/website";

const HOURS = 12;

/**
 * A preview link. Opening it shows the draft on every page of this browser,
 * until "/preview/exit" or twelve hours later. The Location is relative so it
 * stays on the clinic's address behind a proxy.
 */
export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const clinic = await getHostClinic();
  const valid = !!clinic && key !== "exit" && !!(await getDraftByKey(clinic.id, key));
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  const cookie = valid
    ? `${PREVIEW_COOKIE}=${key}; Max-Age=${HOURS * 3600}`
    : `${PREVIEW_COOKIE}=; Max-Age=0`;
  return new Response(null, {
    status: 307,
    headers: {
      Location: "/",
      "Set-Cookie": `${cookie}; Path=/; HttpOnly; SameSite=Lax${secure}`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
