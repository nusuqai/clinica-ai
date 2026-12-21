"use client";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";

/** Phones only: the rail becomes an off-canvas sheet, opened from here. */
export default function MobileBar() {
  const { setOpenMobile } = useSidebar();
  return (
    <header className="flex h-14 flex-shrink-0 items-center gap-3 border-b border-border bg-card px-4 md:hidden">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpenMobile(true)}
        className="rounded-xl text-primary/60 hover:bg-primary/5 hover:text-primary [&_svg]:size-5"
        aria-label="فتح القائمة"
      >
        <Menu />
      </Button>
      <span className="font-heading text-base font-bold text-primary">لوحة إدارة المنصة</span>
    </header>
  );
}
