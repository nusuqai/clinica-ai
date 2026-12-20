"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useSite } from "../site-root";
import { BookingStartProvider } from "./booking";

/** The booking steps over the page someone is reading. */
export function BookingWindow({
  start,
  onClose,
  children,
}: {
  /** The doctor or service already chosen: "doctor=…". */
  start: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { portal } = useSite();
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal container={portal}>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgb(0_0_0/0.6)]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          data-tone="surface"
          className="site-fade fixed inset-x-0 bottom-0 top-6 z-50 overflow-y-auto overscroll-contain rounded-t-3xl bg-surface text-text focus:outline-none md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:max-h-[92vh] md:w-[min(1040px,94vw)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-3xl"
        >
          <DialogPrimitive.Title className="sr-only">حجز موعد</DialogPrimitive.Title>
          <div className="sticky top-0 z-10 flex h-0 justify-end">
            <DialogPrimitive.Close
              aria-label="إغلاق"
              className="m-3 flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-heading hover:brightness-95"
            >
              <X aria-hidden className="size-5" />
            </DialogPrimitive.Close>
          </div>
          <BookingStartProvider value={start}>{children}</BookingStartProvider>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
