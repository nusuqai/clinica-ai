"use client";

import { useState, useTransition } from "react";
import { MapPin } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { setHomeBranchAction } from "@/server/actions/campaigns";

const AUTO = "__auto__";

/** The patient's home branch — decides which branch's number sends them
 *  campaigns. Automatic = where they visit most; staff can pin one. */
export default function HomeBranchPicker({
  profileId,
  branches,
  value,
  manual,
  computedBranchId,
}: {
  profileId: string;
  branches: { id: string; name: string }[];
  value: string | null;
  manual: boolean;
  computedBranchId: string | null;
}) {
  const [current, setCurrent] = useState(manual && value ? value : AUTO);
  const [pending, start] = useTransition();
  const autoName = branches.find((b) => b.id === computedBranchId)?.name;

  return (
    <span className="flex items-center gap-1.5 font-sans text-sm text-muted-foreground">
      <MapPin className="h-3.5 w-3.5" />
      <Select
        value={current}
        disabled={pending}
        onValueChange={(v) => {
          const prev = current;
          setCurrent(v);
          start(async () => {
            const r = await setHomeBranchAction(profileId, v === AUTO ? null : v);
            if (!r.ok) {
              setCurrent(prev);
              toast.error(r.error);
            } else toast.success("تم حفظ فرع المريض");
          });
        }}
      >
        <SelectTrigger className="h-7 w-auto gap-1 border-none bg-transparent px-1 text-sm shadow-none">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={AUTO}>
            تلقائي: {autoName ? `فرع ${autoName}` : "لا زيارات بعد"}
          </SelectItem>
          {branches.map((b) => (
            <SelectItem key={b.id} value={b.id}>
              فرع {b.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </span>
  );
}
