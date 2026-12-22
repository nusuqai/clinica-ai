"use client";

import { useState, useTransition } from "react";
import { MailCheck } from "lucide-react";
import { authRequest } from "@/lib/auth-client";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function ConfirmEmailForm({ token }: { token: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const confirm = () => {
    setError(null);
    startTransition(async () => {
      const { error } = await authRequest("confirm-email", { token });
      if (error) setError(error);
    });
  };

  return (
    <div className="relative z-10 w-full max-w-md text-center">
      <div className="mb-6 flex justify-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10">
          <MailCheck className="h-8 w-8 text-accent" />
        </div>
      </div>
      <h1 className="mb-2 font-heading text-3xl font-bold text-heading">تأكيد البريد الجديد</h1>
      <p className="mb-8 font-sans text-sm leading-relaxed text-text/50">
        بعد التأكيد ستسجّل الدخول بهذا البريد بدلاً من بريدك السابق.
      </p>

      {error && (
        <Alert
          variant="destructive"
          className="mb-6 gap-3 rounded-2xl border-red-100 text-start text-red-600"
        >
          <span className="mt-0.5 flex-shrink-0">⚠</span>
          <span>{error}</span>
        </Alert>
      )}

      <Button
        size="lg"
        onClick={confirm}
        loading={isPending}
        className="w-full rounded-2xl font-semibold shadow-lg shadow-primary/20"
      >
        {!isPending && <MailCheck />}
        {isPending ? "جارٍ التأكيد..." : "تأكيد البريد"}
      </Button>
    </div>
  );
}
