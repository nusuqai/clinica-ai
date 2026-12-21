"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ExternalLink, LayoutDashboard } from "lucide-react";
import { toast } from "sonner";
import { updateClinic } from "@/server/actions/clinics";
import { clinicHost, clinicOrigin } from "@clinica/core/lib/clinic-url";
import { cn } from "@/lib/utils";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { KIND_LABELS, type ClinicKindValue } from "@/app/platform/_components/clinic/kind-picker";
import { UnitsMeter } from "@/app/platform/_components/units-meter";

export interface ClinicHeaderData {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
  kind: ClinicKindValue;
  unitBalance: number;
  lowUnitsThreshold: number;
  aiEnabled: boolean;
}

/**
 * Who this clinic is and the one switch that matters most (is it live), above
 * every tab — so whatever tab is open, it's clear which clinic is being edited.
 */
export default function ClinicHeader({ clinic }: { clinic: ClinicHeaderData }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [pending, start] = useTransition();

  const setActive = (next: boolean) =>
    start(async () => {
      const run = async () => {
        const fd = new FormData();
        fd.set("isActive", String(next));
        const res = await updateClinic(clinic.id, fd);
        if ("error" in res && res.error) return { error: res.error };
        toast.success(next ? "تم تفعيل العيادة" : "تم إيقاف العيادة");
        router.refresh();
      };
      if (next) await run();
      else
        await confirm({
          title: "إيقاف العيادة",
          description: <>إيقاف «{clinic.name}»؟</>,
          warning: "يتوقف موقع العيادة ولوحة تحكمها عن العمل حتى إعادة التفعيل.",
          confirmText: "إيقاف",
          destructive: true,
          onConfirm: run,
        });
    });

  return (
    <div className="mb-6">
      <Link
        href="/platform/clinics"
        className="mb-4 inline-flex items-center gap-1.5 font-sans text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowRight className="h-4 w-4" />
        كل العيادات
      </Link>

      <div className="flex flex-wrap items-center gap-4">
        <ClinicLogo
          src={clinic.logoUrl}
          name={clinic.name}
          className={cn("h-14 w-14 rounded-2xl", !clinic.isActive && "opacity-60 grayscale")}
          fallbackClassName="rounded-2xl"
        />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-2xl font-bold tracking-tight text-foreground">
            {clinic.name}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-sm text-muted-foreground">
            <a
              href={clinicOrigin(clinic.slug)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-primary hover:underline"
              dir="ltr"
            >
              {clinicHost(clinic.slug)}
              <ExternalLink className="h-3 w-3" />
            </a>
            <span aria-hidden>·</span>
            <span>{KIND_LABELS[clinic.kind]}</span>
            <span aria-hidden>·</span>
            <UnitsMeter
              balance={clinic.unitBalance}
              threshold={clinic.lowUnitsThreshold}
              aiEnabled={clinic.aiEnabled}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex h-9 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card px-3 font-sans text-sm">
            <span className={clinic.isActive ? "text-foreground" : "text-muted-foreground"}>
              {clinic.isActive ? "العيادة نشطة" : "العيادة موقوفة"}
            </span>
            <Switch checked={clinic.isActive} onCheckedChange={setActive} disabled={pending} />
          </label>
          <Button asChild variant="outline">
            <a href={`${clinicOrigin(clinic.slug)}/admin`} target="_blank" rel="noreferrer">
              <LayoutDashboard />
              لوحة العيادة
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
