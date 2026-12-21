"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Hint } from "@/components/ui/tooltip";

// Light / dark mode of the clinic site. The choice is a class on <html>
// (`landing-dark`), saved in this browser; globals.css switches the site's
// neutral colours when it's set. THEME_INIT_SCRIPT applies the saved choice
// before the first paint, so a dark-mode visitor never sees a light flash.

const STORAGE_KEY = "clinica-landing-theme";
const DARK_CLASS = "landing-dark";

/** Inline script for the clinic page: restores the saved mode before paint. */
export const THEME_INIT_SCRIPT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="dark")document.documentElement.classList.add("${DARK_CLASS}")}catch(e){}`;

export function ThemeToggle({ className }: { className?: string }) {
  // null until mounted: the server can't know the saved mode.
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    setDark(document.documentElement.classList.contains(DARK_CLASS));
  }, []);

  const toggle = () => {
    const next = !document.documentElement.classList.contains(DARK_CLASS);
    document.documentElement.classList.toggle(DARK_CLASS, next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // Private mode / storage blocked: the switch still works for this visit.
    }
    setDark(next);
  };

  const label = dark ? "الوضع الفاتح" : "الوضع الداكن";
  return (
    <Hint label={label} side="bottom" className="bg-surface text-heading shadow-md">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={toggle}
        aria-label={label}
        aria-pressed={dark ?? undefined}
        className={cn(
          "shrink-0 rounded-full border border-white/[0.12] bg-white/[0.05] text-white/85 hover:bg-white/10 hover:text-accent",
          className
        )}
      >
        {dark ? <Sun /> : <Moon />}
      </Button>
    </Hint>
  );
}
