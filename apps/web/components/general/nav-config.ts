import {
  LayoutDashboard,
  CalendarDays,
  UserCircle,
  Users,
  Clock,
  Stethoscope,
  BarChart3,
  Smartphone,
  MessageSquare,
  MessagesSquare,
  KeyRound,
  BookOpen,
  MapPin,
  Building2,
  Tags,
  BellRing,
  ShieldCheck,
  HeartPulse,
  Sparkles,
  Bot,
  Syringe,
  Megaphone,
  Ban,
} from "lucide-react";
import type { NavItem } from "./sidebar";
import type { Permission } from "@clinica/core/lib/permissions";

// Patients have no dashboard shell: their home is the clinic landing page (see
// the removal of app/(clinic)/dashboard). Only staff (doctor/admin) use the
// sidebar dashboard.
export const navConfig: Record<"doctor" | "admin", NavItem[]> = {
  doctor: [
    { href: "/doctor", label: "الرئيسية", icon: LayoutDashboard },
    { href: "/doctor/appointments", label: "المواعيد", icon: CalendarDays },
    { href: "/doctor/patients", label: "المرضى", icon: Users },
    { href: "/doctor/operations", label: "العمليات", icon: Syringe },
    { href: "/doctor/schedule", label: "جدول العمل", icon: Clock },
    { href: "/doctor/profile", label: "الملف الشخصي", icon: UserCircle },
    { href: "/doctor/my-whatsapp", label: "واتساب الخاص بي", icon: Smartphone },
  ],
  admin: [
    // Each item names the permission that opens it (see lib/permissions.ts);
    // the shell drops what the signed-in member can't manage. `adminOnly`
    // items are for the clinic ADMIN alone.
    { href: "/admin", label: "الرئيسية", icon: LayoutDashboard, permission: "reports" },
    { href: "/admin/team", label: "فريق العمل", icon: ShieldCheck, adminOnly: true },
    {
      href: "/admin/assistant",
      label: "مساعد الفريق",
      icon: Bot,
      adminOnly: true,
      children: [
        { href: "/admin/assistant", label: "الإعدادات والتنبيهات", icon: BellRing },
        { href: "/admin/assistant/chats", label: "محادثات الفريق", icon: MessagesSquare },
      ],
    },
    { href: "/admin/patients", label: "المرضى", icon: HeartPulse, permission: "patients" },
    { href: "/admin/doctors", label: "الأطباء", icon: Stethoscope, permission: "doctors" },
    {
      href: "/admin/services",
      label: "الخدمات",
      icon: Sparkles,
      permission: ["services", "offers"],
    },
    { href: "/admin/specialties", label: "التخصصات", icon: Tags, permission: "clinic" },
    {
      href: "/admin/branches",
      label: "الفروع",
      icon: MapPin,
      permission: ["clinic", "branches"],
    },
    { href: "/admin/settings", label: "معلومات العيادة", icon: Building2, permission: "clinic" },
    { href: "/admin/knowledge", label: "قاعدة المعرفة", icon: BookOpen, permission: "agent" },
    {
      href: "/admin/appointments",
      label: "المواعيد",
      icon: CalendarDays,
      permission: "appointments",
    },
    {
      href: "/admin/operations",
      label: "العمليات",
      icon: Syringe,
      permission: "operations",
    },
    { href: "/admin/messages", label: "الرسائل", icon: MessageSquare, permission: "messages" },
    {
      href: "/admin/campaigns",
      label: "الحملات",
      icon: Megaphone,
      permission: "campaigns",
      children: [
        { href: "/admin/campaigns", label: "الحملات", icon: Megaphone },
        { href: "/admin/campaigns/opt-outs", label: "قائمة الإيقاف", icon: Ban },
      ],
    },
    {
      href: "/admin/whatsapp",
      label: "واتساب",
      icon: Smartphone,
      permission: "whatsapp",
      // Connecting the clinic to Meta (credentials, templates, setup guide) is
      // platform-admin work: the WhatsApp tab of the clinic in /platform/clinics.
      children: [
        {
          href: "/admin/whatsapp/automation",
          label: "التذكيرات والتقييم",
          icon: BellRing,
        },
        {
          href: "/admin/whatsapp/configuration",
          label: "اتصال واتساب",
          icon: KeyRound,
        },
      ],
    },
    // {
    //   href: "/admin/ai",
    //   label: "المساعد الذكي",
    //   icon: Bot,
    //   children: [
    //     { href: "/admin/ai", label: "الإعدادات والرصيد", icon: Wallet },
    //     { href: "/admin/ai/usage", label: "تقرير التكاليف", icon: BarChart3 },
    //   ],
    // },
    { href: "/admin/reports", label: "التقارير", icon: BarChart3, permission: "reports" },
    // Every team member links their own number (#89) — no permission needed.
    { href: "/admin/my-whatsapp", label: "واتساب الخاص بي", icon: Smartphone },
  ],
};

export const roleMeta: Record<"doctor" | "admin", { label: string; pageTitle: string }> = {
  doctor: { label: "طبيب", pageTitle: "لوحة تحكم الطبيب" },
  admin: { label: "مشرف", pageTitle: "لوحة تحكم المسؤول" },
};

/** The admin-dashboard items a member may see: everything for the clinic ADMIN,
    otherwise only what their role's permissions open. */
// A solo-doctor clinic has one doctor and no specialty catalogue to manage (the
// doctor form creates the specialty inline): drop that page, singular label.
function soloAdminNav(items: NavItem[]): NavItem[] {
  return items
    .filter((item) => item.href !== "/admin/specialties")
    .map((item) => (item.href === "/admin/doctors" ? { ...item, label: "الطبيب" } : item));
}

export function visibleAdminNav(
  permissions: readonly Permission[],
  isClinicAdmin: boolean,
  soloDoctor = false
) {
  const items = soloDoctor ? soloAdminNav(navConfig.admin) : navConfig.admin;
  if (isClinicAdmin) return items;
  return items.filter((item) => {
    if (item.adminOnly) return false;
    if (!item.permission) return true;
    const needed = Array.isArray(item.permission) ? item.permission : [item.permission];
    return needed.some((p) => permissions.includes(p));
  });
}
