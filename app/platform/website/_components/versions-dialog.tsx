"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { restoreWebsiteVersionAction, websiteVersionsAction } from "@/server/actions/website";
import type { SiteDesign } from "@/lib/website/types";
import type { VersionRow } from "@/server/services/website";

const when = (iso: string) =>
  new Date(iso).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });

/** Every published copy, and a way back to any of them. */
export function VersionsDialog({
  clinicId,
  open,
  onOpenChange,
  beforeRestore,
  onRestored,
}: {
  clinicId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Waits for a save in progress, so it cannot land on top of the old version. */
  beforeRestore: () => Promise<unknown>;
  onRestored: (restored: { design: SiteDesign; revision: number }) => void;
}) {
  const [rows, setRows] = useState<VersionRow[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setRows(null);
    websiteVersionsAction(clinicId)
      .then(setRows)
      .catch(() => {
        toast.error("تعذّر تحميل النسخ.");
        onOpenChange(false);
      });
  }, [open, clinicId, onOpenChange]);

  const restore = async (version: VersionRow) => {
    setBusy(version.id);
    try {
      await beforeRestore();
      const result = await restoreWebsiteVersionAction(clinicId, version.id);
      if (!result.ok) return void toast.error(result.error);
      toast.success(`عادت النسخة ${version.number} إلى المسودة. راجعها ثم انشرها.`);
      onOpenChange(false);
      onRestored(result.data);
    } catch {
      toast.error("تعذّر الاسترجاع. أعد المحاولة.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-w-lg">
        <DialogHeader>
          <DialogTitle>النسخ المنشورة</DialogTitle>
          <DialogDescription>
            الاسترجاع يضع النسخة في المسودة مكان ما فيها الآن، ولا يغيّر ما يراه الزوار قبل النشر.
          </DialogDescription>
        </DialogHeader>
        {!rows ? (
          <div className="space-y-2">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : rows.length ? (
          <ul className="max-h-[55vh] divide-y divide-border overflow-y-auto">
            {rows.map((v) => (
              <li key={v.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1 font-sans">
                  <p className="text-sm font-medium text-foreground">
                    نسخة {v.number}
                    {v.live && <span className="ms-2 text-xs text-emerald-700">المنشورة الآن</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {when(v.publishedAt)}
                    {v.by && `، ${v.by}`}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  loading={busy === v.id}
                  disabled={!!busy}
                  onClick={() => restore(v)}
                >
                  استرجاع
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center font-sans text-sm text-muted-foreground">
            لم يُنشر الموقع بعد. كل نشر يحفظ نسخة هنا.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
