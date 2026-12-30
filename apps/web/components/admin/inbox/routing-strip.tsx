"use client";

import { useEffect, useState, useTransition } from "react";
import { GitBranch } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchConversationRouting, moveConversationToBranch } from "@/server/actions/inbox";
import type { ConversationRouting } from "@clinica/core/server/services/agentRouting";

const RECEPTION = "reception";

/**
 * Branch routing (the clinic's agents hand patients between branches): which
 * branch's AI agent holds this chat, and a control to move it — to another
 * branch, or back to reception. Renders nothing when the clinic doesn't route.
 */
export function RoutingStrip({ conversationId }: { conversationId: string }) {
  const [routing, setRouting] = useState<ConversationRouting | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let live = true;
    setRouting(null);
    fetchConversationRouting(conversationId)
      .then((r) => live && setRouting(r))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [conversationId]);

  if (!routing?.enabled) return null;

  const current = routing.branch?.id ?? RECEPTION;
  // A branch that lost its agents still shows as the current holder.
  const options = [
    ...routing.branches,
    ...(routing.branch && !routing.branches.some((b) => b.id === routing.branch!.id)
      ? [routing.branch]
      : []),
  ];

  function move(value: string) {
    if (value === current) return;
    const branchId = value === RECEPTION ? null : value;
    const previous = routing;
    setRouting((r) =>
      r ? { ...r, branch: branchId ? (options.find((b) => b.id === branchId) ?? null) : null } : r
    );
    start(async () => {
      const res = await moveConversationToBranch(conversationId, branchId);
      if (!res.ok) {
        setRouting(previous);
        toast.error(res.error);
        return;
      }
      toast.success(branchId ? "تم تحويل المحادثة إلى الفرع" : "تمت إعادة المحادثة إلى الاستقبال");
    });
  }

  return (
    <div className="flex flex-shrink-0 items-center gap-2 border-b border-border px-3 py-2 md:px-5">
      <GitBranch className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
      <span className="font-sans text-xs text-muted-foreground">المحادثة الآن مع</span>
      <Select value={current} onValueChange={move} disabled={pending}>
        <SelectTrigger
          aria-label="الفرع الذي يتولى المحادثة"
          className="h-8 w-auto min-w-36 rounded-full px-3 text-xs"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={RECEPTION}>الاستقبال</SelectItem>
          {options.map((b) => (
            <SelectItem key={b.id} value={b.id}>
              {b.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
