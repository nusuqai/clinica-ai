"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, LogOut, Menu, UserRound } from "lucide-react";
import { signOut } from "@/server/actions/auth";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { navigationMenuTriggerStyle } from "@/components/ui/navigation-menu";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Hint } from "@/components/ui/tooltip";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { ThemeToggle } from "./theme-toggle";

/** Nav link styling on the dark (navy / transparent-over-hero) bar. */
export const DARK_NAV_LINK = cn(
  navigationMenuTriggerStyle(),
  "font-normal text-white/80 hover:bg-white/10 hover:text-accent focus:bg-white/10 focus:text-accent"
);

/** Round avatar (the patient's initials) that opens their profile page. */
function ProfileAvatar({ name }: { name: string | null }) {
  const initials =
    (name ?? "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("") || null;
  return (
    <Hint label="الملف الشخصي" side="bottom" className="bg-surface text-heading shadow-md">
      <Link href="/profile" aria-label="الملف الشخصي" className="group rounded-full">
        <Avatar className="h-9 w-9 border-2 border-white/30 transition-colors group-hover:border-accent">
          <AvatarFallback className="bg-white/10 font-heading text-sm font-bold text-white transition-colors group-hover:bg-accent">
            {initials ?? <UserRound className="h-4 w-4" />}
          </AvatarFallback>
        </Avatar>
      </Link>
    </Hint>
  );
}

interface LandingNavProps {
  isAuthenticated: boolean;
  isPatient: boolean;
  /** Signed-in patient's name — shown as the avatar linking to /profile. */
  userName?: string | null;
  /** Signed-in patient's dashboard URL (their clinic). */
  dashboardHref?: string;
  /** Brand shown in the nav (defaults to the product name). */
  brandName?: string;
  /** Where the logo/home link points (a clinic landing when scoped). */
  homeHref?: string;
  /** Auth links — clinic-scoped on a per-clinic landing. */
  loginHref?: string;
  registerHref?: string;
  /** Clinic logo shown instead of the default icon, when provided. */
  logoUrl?: string | null;
  /** Label of the #doctors link — "الطبيب" on a solo-doctor clinic. */
  doctorsLabel?: string;
  /** Whether the services / packages sections exist (their links are hidden otherwise). */
  hasServices?: boolean;
  hasPackages?: boolean;
}

/** Pill link inside the desktop nav group; `active` marks the section in view. */
function pillClass(active: boolean) {
  return cn(
    "rounded-full px-4 py-2 font-sans text-[13.5px] transition-colors",
    active
      ? "bg-accent/20 font-semibold text-white shadow-[inset_0_0_0_1px_rgb(var(--brand-accent)/0.35)]"
      : "text-white/75 hover:bg-white/[0.08] hover:text-white"
  );
}

export function LandingNav({
  isAuthenticated,
  isPatient,
  userName = null,
  dashboardHref = "/",
  brandName = "ClinicaAI",
  homeHref = "/",
  loginHref = "/login",
  registerHref = "/register",
  logoUrl = null,
  doctorsLabel = "الأطباء",
  hasServices = false,
  hasPackages = false,
}: LandingNavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const progressRef = useRef<HTMLElement>(null);

  const links = [
    { href: "#doctors", label: doctorsLabel },
    ...(hasServices ? [{ href: "#services", label: "الخدمات والأسعار" }] : []),
    ...(hasPackages ? [{ href: "#packages", label: "الباقات" }] : []),
    { href: "#book", label: "احجز موعد" },
    // Always shown: patients see their appointments, visitors a sign-in prompt.
    { href: "#my-appointments", label: "مواعيدي" },
    { href: "#faq", label: "الأسئلة الشائعة" },
  ];
  const sectionIds = links.map((l) => l.href.slice(1)).join(",");

  // Bar shadow + reading progress line.
  useEffect(() => {
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrolled(y > 8);
      if (progressRef.current)
        progressRef.current.style.transform = `scaleX(${Math.min(1, y / max)})`;
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Highlight the link of the section in view.
  useEffect(() => {
    const els = sectionIds
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-22% 0px -55% 0px", threshold: [0, 0.1, 0.25, 0.5] }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sectionIds]);

  const bookButton = (
    <Button
      asChild
      variant="accent"
      className="h-auto gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold shadow-[0_10px_24px_-8px_rgb(var(--brand-accent)/0.7)] hover:bg-accent hover:opacity-95"
    >
      <a href="#book">
        <CalendarDays className="h-4 w-4" />
        احجز موعدك
      </a>
    </Button>
  );

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={cn(
          "relative border-b border-accent/15 bg-primary/90 backdrop-blur-xl transition-shadow duration-300",
          scrolled && "shadow-[0_14px_34px_-14px_rgba(4,12,24,0.75)]"
        )}
      >
        {/* Accent glow on the bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(520px_120px_at_88%_-40px,rgb(var(--brand-accent)/0.22),transparent_70%)]"
        />
        <nav className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link href={homeHref} className="flex min-w-0 items-center gap-2.5">
            <ClinicLogo
              src={logoUrl}
              name={brandName}
              className="h-10 w-10 rounded-[13px]"
              fallbackClassName="rounded-[13px]"
            />
            <span className="truncate font-heading text-lg font-semibold text-white">
              {brandName}
            </span>
          </Link>

          {/* Desktop links */}
          <div className="hidden items-center gap-0.5 rounded-full border border-white/[0.09] bg-white/[0.05] p-1 xl:flex">
            {links.map((l) => (
              <a key={l.href} href={l.href} className={pillClass(active === l.href.slice(1))}>
                {l.label}
              </a>
            ))}
          </div>

          {/* Auth buttons */}
          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            <ThemeToggle />
            {isAuthenticated && isPatient ? (
              // A patient's home is this landing page, so there's no separate
              // dashboard to link to — just their profile, and signing out.
              <>
                <ProfileAvatar name={userName} />
                <form action={signOut}>
                  <Hint
                    label="تسجيل الخروج"
                    side="bottom"
                    className="bg-surface text-heading shadow-md"
                  >
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon"
                      aria-label="تسجيل الخروج"
                      className="rounded-full text-white/80 hover:bg-white/10 hover:text-accent"
                    >
                      <LogOut />
                    </Button>
                  </Hint>
                </form>
                {bookButton}
              </>
            ) : isAuthenticated ? (
              <>
                <Button
                  asChild
                  variant="outline"
                  className="h-auto rounded-full border-white/[0.16] bg-white/[0.04] px-4 py-2.5 text-[13px] text-white hover:border-accent/50 hover:bg-white/10 hover:text-white"
                >
                  <Link href={dashboardHref}>لوحة التحكم</Link>
                </Button>
                {bookButton}
              </>
            ) : (
              <>
                <Button
                  asChild
                  variant="outline"
                  className="h-auto gap-1.5 rounded-full border-white/[0.16] bg-white/[0.04] px-4 py-2.5 text-[13px] text-white hover:border-accent/50 hover:bg-white/10 hover:text-white"
                >
                  <Link href={loginHref}>
                    <UserRound className="h-4 w-4" />
                    تسجيل الدخول
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  className="h-auto rounded-full px-3 py-2.5 text-[13px] text-white/80 hover:bg-white/10 hover:text-white"
                >
                  <Link href={registerHref}>إنشاء حساب</Link>
                </Button>
                {bookButton}
              </>
            )}
          </div>

          {/* Mobile: theme toggle + menu drawer from the hamburger's side (left, on this RTL page). */}
          <ThemeToggle className="-me-2 ms-auto lg:hidden" />
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 rounded-xl border border-white/[0.12] bg-white/[0.05] text-white hover:bg-white/10 hover:text-white lg:hidden [&_svg]:size-6"
                aria-label="القائمة"
              >
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              aria-describedby={undefined}
              className="w-72 border-0 bg-primary p-6 pt-14 text-white [&>button]:text-white"
            >
              <SheetTitle className="sr-only">القائمة</SheetTitle>
              <nav className="flex flex-col gap-1">
                <SheetClose asChild>
                  <a
                    href="#book"
                    className="mb-2 flex items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 font-sans text-sm font-semibold text-white"
                  >
                    <CalendarDays className="h-4 w-4" />
                    احجز موعدك
                  </a>
                </SheetClose>
                {/* The drawer has its own book button above. */}
                {links
                  .filter((l) => l.href !== "#book")
                  .map((l) => (
                    <SheetClose asChild key={l.href}>
                      <a
                        href={l.href}
                        className={cn(
                          "rounded-lg px-3 py-2.5 font-sans text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-accent",
                          l.href === "#my-appointments" && "font-medium text-accent"
                        )}
                      >
                        {l.label}
                      </a>
                    </SheetClose>
                  ))}
                {isAuthenticated && isPatient ? (
                  <SheetClose asChild>
                    <Link
                      href="/profile"
                      className="flex items-center gap-2 rounded-lg px-3 py-2.5 font-sans text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-accent"
                    >
                      <UserRound className="h-4 w-4" />
                      الملف الشخصي
                    </Link>
                  </SheetClose>
                ) : null}
                {isAuthenticated && isPatient ? (
                  <form action={signOut} className="mt-4 border-t border-white/10 pt-4">
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 font-sans text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-accent"
                    >
                      <LogOut className="h-4 w-4" />
                      تسجيل الخروج
                    </button>
                  </form>
                ) : !isAuthenticated ? (
                  <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4">
                    <Button
                      asChild
                      variant="outline"
                      className="h-auto rounded-lg border-white/30 bg-transparent px-4 py-2 text-center text-sm text-white hover:bg-transparent"
                    >
                      <Link href={loginHref}>تسجيل الدخول</Link>
                    </Button>
                    <Button
                      asChild
                      variant="accent"
                      className="h-auto rounded-lg px-4 py-2 text-center text-sm"
                    >
                      <Link href={registerHref}>إنشاء حساب</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="mt-4 border-t border-white/10 pt-4">
                    <Button
                      asChild
                      variant="accent"
                      className="h-auto w-full rounded-lg px-4 py-2 text-sm"
                    >
                      <Link href={dashboardHref}>لوحة التحكم</Link>
                    </Button>
                  </div>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </nav>

        {/* Reading progress */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-px h-0.5 overflow-hidden"
        >
          <i
            ref={progressRef}
            className="block h-full w-full origin-right scale-x-0 bg-gradient-to-l from-accent/60 via-accent to-white/80 shadow-[0_0_10px_rgb(var(--brand-accent)/0.8)]"
          />
        </div>
      </div>

      {/* Mobile: quick strip to jump between sections */}
      <nav
        aria-label="الانتقال للأقسام"
        className="flex h-12 items-center gap-1.5 overflow-x-auto border-b border-border bg-surface/95 px-3 backdrop-blur [scrollbar-width:none] xl:hidden [&::-webkit-scrollbar]:hidden"
      >
        {links.map((l) => (
          <a
            key={l.href}
            href={l.href}
            className={cn(
              "inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-xl px-3.5 font-sans text-xs font-semibold transition-colors",
              active === l.href.slice(1)
                ? "bg-primary text-accent shadow-[0_6px_14px_-8px_rgb(var(--brand-primary)/0.7)]"
                : "bg-background text-text/60"
            )}
          >
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
