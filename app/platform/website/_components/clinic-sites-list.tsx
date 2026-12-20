"use client";

import { ExternalLink, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { SAMPLE_SITES } from "@/lib/website/sites";
import { createWebsiteAction } from "@/server/actions/website";

interface Row {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
  url: string;
  site: { version: number | null; changed: boolean } | null;
}

/** Every clinic, and where its website stands. */
export function ClinicSitesList({ clinics }: { clinics: Row[] }) {
  const [query, setQuery] = useState("");
  const [starting, setStarting] = useState<Row | null>(null);
  const q = query.trim().toLowerCase();
  const shown = clinics.filter((c) => c.name.toLowerCase().includes(q) || c.slug.includes(q));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold text-foreground">مواقع العيادات</h2>
          <p className="mt-1 font-sans text-sm text-muted-foreground">
            العيادة التي ليس لها موقع منشور تظهر بصفحتها الحالية.
          </p>
        </div>
        <Input
          type="search"
          aria-label="ابحث عن عيادة"
          placeholder="ابحث باسم العيادة"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full sm:w-64"
        />
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {shown.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
            <ClinicLogo src={c.logoUrl} name={c.name} className="size-10 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-sans text-sm font-medium text-foreground">{c.name}</p>
              <Status row={c} />
            </div>
            {c.site?.version && (
              <Button asChild variant="ghost" size="sm">
                <a href={c.url} target="_blank" rel="noreferrer">
                  <ExternalLink />
                  افتح الموقع
                </a>
              </Button>
            )}
            {c.site ? (
              <Button asChild size="sm" variant="outline">
                <Link href={`/platform/website/clinics/${c.id}`}>
                  <Pencil />
                  تعديل
                </Link>
              </Button>
            ) : (
              <Button size="sm" onClick={() => setStarting(c)}>
                <Plus />
                إنشاء الموقع
              </Button>
            )}
          </li>
        ))}
        {!shown.length && (
          <li className="p-10 text-center font-sans text-sm text-muted-foreground">
            {clinics.length ? "لا توجد عيادة بهذا الاسم." : "لا توجد عيادات بعد."}
          </li>
        )}
      </ul>
      {starting && <StartDialog clinic={starting} onClose={() => setStarting(null)} />}
    </div>
  );
}

function Status({ row: { site, isActive } }: { row: Row }) {
  const [text, dot] = !isActive
    ? ["العيادة موقوفة", "bg-muted-foreground"]
    : !site
      ? ["بلا موقع خاص", "bg-border"]
      : !site.version
        ? ["مسودة لم تُنشر", "bg-amber-500"]
        : site.changed
          ? [`منشور (نسخة ${site.version})، وفيه تعديلات لم تُنشر`, "bg-emerald-600"]
          : [`منشور (نسخة ${site.version})`, "bg-emerald-600"];
  return (
    <p className="mt-0.5 flex items-center gap-2 font-sans text-xs text-muted-foreground">
      <span aria-hidden className={cn("size-2 rounded-full", dot)} />
      {text}
    </p>
  );
}

function StartDialog({ clinic, onClose }: { clinic: Row; onClose: () => void }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const create = (sample: string) =>
    start(async () => {
      const result = await createWebsiteAction(clinic.id, sample);
      if (!result.ok) return void toast.error(result.error);
      router.push(`/platform/website/clinics/${clinic.id}`);
    });
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent dir="rtl" className="max-w-xl">
        <DialogHeader>
          <DialogTitle>موقع «{clinic.name}»</DialogTitle>
          <DialogDescription>
            اختر نقطة البداية. تظهر ببيانات العيادة، وكل شيء فيها قابل للتغيير. لا يراها أحد قبل
            النشر.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid gap-2 sm:grid-cols-2">
          {SAMPLE_SITES.map((s) => {
            const { primary, secondary, accent, background } = s.theme.palette;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => create(s.id)}
                  className="flex h-full w-full flex-col gap-2 rounded-xl border border-border p-4 text-start transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-60"
                >
                  <span className="flex h-6 w-24 overflow-hidden rounded-md ring-1 ring-black/10">
                    {[primary, secondary, accent, background].map((color) => (
                      <span key={color} className="flex-1" style={{ backgroundColor: color }} />
                    ))}
                  </span>
                  <span className="font-sans text-sm font-medium text-foreground">{s.name}</span>
                  <span className="font-sans text-xs leading-relaxed text-muted-foreground">
                    {s.description}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
