"use client";

import { startTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoadError({ retry }: { retry: () => void }) {
  const router = useRouter();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="font-heading text-xl font-bold text-foreground">تعذّر تحميل الصفحة</h1>
      <p className="max-w-sm font-sans text-sm text-muted-foreground">
        حدث خطأ مؤقت. حاول مرة أخرى بعد لحظات.
      </p>
      <Button
        className="mt-2"
        onClick={() =>
          // `retry` alone renders the same failed answer again: ask the server for a new one.
          startTransition(() => {
            router.refresh();
            retry();
          })
        }
      >
        <RotateCw /> إعادة المحاولة
      </Button>
    </div>
  );
}
