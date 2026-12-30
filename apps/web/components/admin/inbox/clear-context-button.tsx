"use client";

import { useTransition } from "react";
import { Eraser } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { clearConversationAiContext } from "@/server/actions/inbox";
import { DEV_TOOLS_ENABLED } from "@clinica/core/lib/dev-tools";

/**
 * Testing tool (NEXT_PUBLIC_DEV_TOOLS): the AI forgets this chat and starts over, so one test
 * number can replay case after case. The messages stay for the staff; a
 * divider in the thread marks where the AI's memory now starts.
 */
export function ClearContextButton({
  conversationId,
  onCleared,
}: {
  conversationId: string;
  onCleared: (at: Date) => void;
}) {
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  if (!DEV_TOOLS_ENABLED) return null;

  async function clear() {
    const ok = await confirm({
      title: "مسح ذاكرة الذكاء الاصطناعي",
      description:
        "سيتجاهل الذكاء الاصطناعي كل الرسائل السابقة في هذه المحادثة ويبدأ من جديد، وتعود المحادثة إلى بدايتها في توجيه الفروع. الرسائل تبقى ظاهرة للفريق، والمواعيد لا تتغير.",
      warning: "أداة للاختبار فقط.",
    });
    if (!ok) return;
    start(async () => {
      const res = await clearConversationAiContext(conversationId);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      onCleared(new Date());
      toast.success("تم مسح ذاكرة الذكاء الاصطناعي لهذه المحادثة");
    });
  }

  return (
    <div className="flex flex-shrink-0 items-center gap-2 border-b border-dashed border-border px-3 py-1.5 md:px-5">
      <span className="font-sans text-[11px] text-muted-foreground">أداة اختبار</span>
      <Button
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 rounded-full px-3 text-xs"
        disabled={pending}
        onClick={clear}
      >
        <Eraser className="h-3.5 w-3.5" />
        مسح ذاكرة الذكاء الاصطناعي
      </Button>
    </div>
  );
}
