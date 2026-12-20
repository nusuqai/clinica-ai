import Link from "next/link";
import { requirePlatformAdmin } from "@/lib/auth";
import { MANIFEST } from "@/lib/website/design";
import { variantUsage } from "@/server/services/website";

/** Which websites draw each shape, to know who a change would reach. */
export default async function ComponentUsagePage() {
  await requirePlatformAdmin();
  const usage = await variantUsage();
  const groups = MANIFEST.components.map((c) => ({
    ...c,
    rows: c.variants
      .map((v) => ({ ...v, sites: usage[`${c.id}/${v.id}`] ?? [] }))
      .filter((v) => v.sites.length || v.retired),
  }));
  const used = groups.filter((g) => g.rows.length);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-8">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">استخدام المكونات</h2>
        <p className="mt-1 font-sans text-sm leading-relaxed text-muted-foreground">
          قبل تعديل شكل أو إيقافه، هذه هي المواقع التي يظهر فيها. إصلاح صغير يصل لكل موقع وحده، أما
          التغيير الكبير فيكون شكلًا جديدًا.
        </p>
      </div>
      {used.length ? (
        used.map((g) => (
          <section key={g.id} className="space-y-2">
            <h3 className="font-sans text-sm font-medium text-foreground">{g.name}</h3>
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {g.rows.map((v) => (
                <li
                  key={v.id}
                  className="grid gap-1 p-4 font-sans text-sm sm:grid-cols-[200px_1fr]"
                >
                  <span className="text-foreground">
                    {v.name}
                    {v.retired && <span className="ms-2 text-xs text-amber-700">متوقف</span>}
                  </span>
                  <span className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                    {v.sites.map((s) => (
                      <Link
                        key={s.clinicId}
                        href={`/platform/website/clinics/${s.clinicId}`}
                        className="hover:text-foreground hover:underline"
                      >
                        {s.clinicName}
                        {!s.live && " (مسودة)"}
                        {!s.draft && " (المنشور فقط)"}
                      </Link>
                    ))}
                    {!v.sites.length && "لا يستخدمه أي موقع، ويمكن حذفه."}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <p className="rounded-xl border border-dashed border-border p-10 text-center font-sans text-sm text-muted-foreground">
          لا توجد مواقع محفوظة بعد.
        </p>
      )}
    </div>
  );
}
