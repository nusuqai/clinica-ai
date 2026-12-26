"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { rejectClinicRequest } from "@/server/actions/clinics";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { CreateClinicDialog } from "@/app/platform/_components/clinic/create-clinic-dialog";

interface RequestSummary {
  id: string;
  requesterName: string;
  requesterEmail: string;
  requesterPhone: string | null;
  requestedClinicName: string;
  requestedSlug: string | null;
}

/**
 * Approve opens the create-clinic form pre-filled from the request, so the
 * reviewer can fix a typo or pick the type and logo before the clinic exists.
 */
export default function RequestActions({ request }: { request: RequestSummary }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();

  const reject = () =>
    start(async () => {
      await confirm({
        title: "رفض الطلب",
        description: <>رفض طلب «{request.requestedClinicName}»؟</>,
        warning: "يصل مقدّم الطلب بريد بالرفض.",
        confirmText: "رفض",
        destructive: true,
        onConfirm: async () => {
          const res = await rejectClinicRequest(request.id);
          if (res.error) return { error: res.error };
          toast.success("تم رفض الطلب");
          router.refresh();
        },
      });
    });

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" disabled={pending} onClick={() => setOpen(true)}>
        موافقة…
      </Button>
      <Button size="sm" variant="ghost" disabled={pending} onClick={reject}>
        رفض
      </Button>
      <CreateClinicDialog
        open={open}
        onOpenChange={setOpen}
        requestId={request.id}
        initial={{
          name: request.requestedClinicName,
          slug: (request.requestedSlug ?? "").toLowerCase(),
          logoUrl: "",
          primaryColor: "",
          accentColor: "",
          adminName: request.requesterName,
          adminEmail: request.requesterEmail,
          adminPhone: request.requesterPhone ?? "",
          kind: "CENTER",
        }}
      />
    </div>
  );
}
