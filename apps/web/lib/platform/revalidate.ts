import "server-only";
import { revalidatePath } from "next/cache";

/**
 * Refresh the whole platform console after a write. A clinic's data now shows
 * in several places at once (the clinics table, its detail tabs, the AI and
 * WhatsApp overviews), so a write revalidates the console layout rather than
 * guessing which pages render what it touched.
 */
export function revalidatePlatform() {
  revalidatePath("/platform", "layout");
}
