"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ClipboardList,
  Gauge,
  LayoutTemplate,
  MessageCircle,
  LogOut,
  ChevronRight,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/server/actions/auth";
import { cn } from "@/lib/utils";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { HIDE_COLLAPSED, NAV_BUTTON, navIconClass } from "@/components/general/sidebar";
import { useRecentClinics } from "./recent-clinics";

interface NavLink {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface Props {
  email: string;
  pendingRequests: number;
}

/**
 * The platform console's rail. Same navy rail and cyan active state as the
 * clinic dashboard, so the two consoles read as one product — but the identity
 * at the top is the platform's, and below the pages sits the short list of
 * clinics this admin opened last.
 */
export default function PlatformSidebar({ email, pendingRequests }: Props) {
  const pathname = usePathname();
  const recent = useRecentClinics();
  const { state, toggleSidebar, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  const links: NavLink[] = [
    { href: "/platform/clinics", label: "العيادات", icon: Building2 },
    {
      href: "/platform/requests",
      label: "طلبات العيادات",
      icon: ClipboardList,
      badge: pendingRequests,
    },
    { href: "/platform/ai", label: "استهلاك الذكاء الاصطناعي", icon: Gauge },
    { href: "/platform/whatsapp", label: "حالة واتساب", icon: MessageCircle },
    { href: "/platform/website", label: "مكتبة المواقع", icon: LayoutTemplate },
  ];

  const onNavigate = () => {
    if (isMobile) setOpenMobile(false);
  };

  // The clinics list stays lit on a clinic's own page — unless that clinic is
  // in the "recent" list, which then carries the highlight itself.
  const activeClinicId = pathname.match(/^\/platform\/clinics\/([^/]+)/)?.[1] ?? null;
  const recentActive = activeClinicId !== null && recent.some((c) => c.id === activeClinicId);
  const isActive = (href: string) =>
    href === "/platform/clinics"
      ? pathname === href || (pathname.startsWith(href + "/") && !recentActive)
      : pathname === href || pathname.startsWith(href + "/");

  return (
    <Sidebar side="right" collapsible="icon" className="border-white/5">
      <SidebarHeader className="h-16 flex-row items-center gap-3 border-b border-white/10 px-4 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent/20 text-accent">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className={cn("min-w-0 leading-tight", HIDE_COLLAPSED)}>
          <p className="truncate font-heading text-lg font-bold tracking-wide text-white">Nusuq</p>
          <p className="truncate font-sans text-[11px] text-white/50">لوحة إدارة المنصة</p>
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0">
        <SidebarGroup className="px-2 py-3 group-data-[collapsible=icon]:items-center">
          <SidebarMenu className="gap-0.5">
            {links.map(({ href, label, icon: Icon, badge }) => {
              const active = isActive(href);
              return (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    asChild
                    isActive={active}
                    tooltip={label}
                    className={NAV_BUTTON}
                  >
                    <Link href={href} onClick={onNavigate}>
                      <span className="relative shrink-0">
                        <Icon className={navIconClass(active)} />
                        {!!badge && collapsed && (
                          <span className="absolute -end-1 -top-1 h-2.5 w-2.5 rounded-full border border-primary bg-amber-400" />
                        )}
                      </span>
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {!!badge && (
                    <SidebarMenuBadge className="!top-2.5 rounded-full bg-amber-400/20 px-1.5 text-amber-300">
                      {badge.toLocaleString("en-US")}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>

        {recent.length > 0 && (
          <SidebarGroup className="px-2 py-2 group-data-[collapsible=icon]:items-center">
            <SidebarGroupLabel className="px-3 font-sans text-[11px] font-medium text-white/40">
              عيادات فتحتها مؤخراً
            </SidebarGroupLabel>
            <SidebarMenu className="gap-0.5">
              {recent.map((c) => {
                const active = activeClinicId === c.id;
                return (
                  <SidebarMenuItem key={c.id}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={c.name}
                      className={NAV_BUTTON}
                    >
                      <Link href={`/platform/clinics/${c.id}`} onClick={onNavigate}>
                        <ClinicLogo
                          src={c.logoUrl}
                          name={c.name}
                          className="h-5 w-5 shrink-0 rounded-md"
                          fallbackClassName="rounded-md bg-white/10 text-white/60 [&_svg]:h-3 [&_svg]:w-3"
                        />
                        <span className="truncate">{c.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="gap-1 border-t border-white/10 p-3 group-data-[collapsible=icon]:items-center">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <Avatar className="h-8 w-8 rounded-full">
            <AvatarFallback className="bg-accent/30 font-sans text-xs font-bold uppercase text-accent">
              {email.slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div className={cn("overflow-hidden", HIDE_COLLAPSED)}>
            <p className="font-sans text-xs text-white/40">مسؤول المنصة</p>
            <p
              className="truncate font-sans text-sm font-medium leading-tight text-white"
              dir="ltr"
            >
              {email}
            </p>
          </div>
        </div>

        <SidebarMenu>
          <SidebarMenuItem>
            <form action={signOut}>
              <SidebarMenuButton
                type="submit"
                tooltip="تسجيل الخروج"
                className={cn(NAV_BUTTON, "text-white/60 hover:bg-red-500/15 hover:text-red-400")}
              >
                <span className="shrink-0">
                  <LogOut className="size-5" />
                </span>
                <span>تسجيل الخروج</span>
              </SidebarMenuButton>
            </form>
          </SidebarMenuItem>
          <SidebarMenuItem className="hidden md:block">
            <SidebarMenuButton
              onClick={toggleSidebar}
              tooltip="توسيع القائمة"
              className={cn(
                NAV_BUTTON,
                "h-9 text-xs text-white/30 hover:bg-white/5 hover:text-white/60"
              )}
            >
              <ChevronRight
                className={cn(
                  "size-4 shrink-0 transition-transform duration-300 motion-reduce:transition-none",
                  collapsed ? "rotate-180" : "rotate-0"
                )}
              />
              <span>طي القائمة</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
