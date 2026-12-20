import "server-only";
import { redirect } from "next/navigation";
import { getClinicContext, roleHome } from "@/lib/auth";
import { visitDate } from "@/lib/slot-time";
import { packageView, recordView, visitView, type AccountView } from "@/lib/website/account";
import { myPastVisitsPageAction, myRecordsPageAction } from "@/server/actions/patient";
import { getPatientAppointments, type PatientAppointment } from "./appointments";
import { listCategories } from "./catalog";
import { listPatientPackages } from "./packages";

/** Visits without an hour count from the start of their day. */
const startOf = (a: PatientAppointment) => new Date(a.slot?.startTime ?? visitDate(a) ?? 0);

/** The signed-in patient's own page. Anyone else is sent where they belong. */
export async function loadAccount(services: { id: string; name: string }[]): Promise<AccountView> {
  const ctx = await getClinicContext();
  if (!ctx) redirect("/login");
  if (ctx.role !== "PATIENT") redirect(roleHome(ctx.role));
  const clinicId = ctx.clinic.id;
  const [upcoming, past, records, packages, categories] = await Promise.all([
    getPatientAppointments(ctx.user.id, { clinicId, upcoming: true }),
    myPastVisitsPageAction({}, 1),
    myRecordsPageAction({}, 1),
    listPatientPackages(clinicId, ctx.user.id),
    listCategories(clinicId),
  ]);
  const names = {
    category: (id: string) => categories.find((c) => c.id === id)?.name,
    service: (id: string) => services.find((s) => s.id === id)?.name,
  };
  return {
    upcoming: upcoming.sort((a, b) => Number(startOf(a)) - Number(startOf(b))).map(visitView),
    past: { items: past.items.map(visitView), hasMore: past.hasMore },
    records: { items: records.items.map(recordView), hasMore: records.hasMore },
    // What can still be used comes first.
    packages: packages
      .map((p) => packageView(p, names))
      .sort((a, b) => Number(b.active) - Number(a.active)),
  };
}
