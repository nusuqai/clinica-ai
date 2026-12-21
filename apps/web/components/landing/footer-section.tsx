import { Stethoscope } from "lucide-react";
import Link from "next/link";

interface FooterSectionProps {
  brandName?: string;
  tagline?: string;
  loginHref?: string;
  registerHref?: string;
  /** Label of the #doctors link — "الطبيب" on a solo-doctor clinic. */
  doctorsLabel?: string;
  /** Whether the services / packages sections exist (their links are hidden otherwise). */
  hasServices?: boolean;
  hasPackages?: boolean;
}

export function FooterSection({
  brandName = "ClinicaAI",
  tagline = "منصة العيادة الذكية — احجز مواعيدك مع أفضل الأطباء بسهولة وأمان",
  loginHref = "/login",
  registerHref = "/register",
  doctorsLabel = "الأطباء",
  hasServices = false,
  hasPackages = false,
}: FooterSectionProps = {}) {
  const linkClass = "block font-sans text-sm text-white/70 transition-colors hover:text-accent";
  const sections = [
    { href: "#doctors", label: doctorsLabel },
    ...(hasServices ? [{ href: "#services", label: "الخدمات والأسعار" }] : []),
    ...(hasPackages ? [{ href: "#packages", label: "الباقات" }] : []),
    { href: "#book", label: "احجز موعدك" },
    { href: "#faq", label: "الأسئلة الشائعة" },
  ];
  return (
    <footer className="mt-auto border-t border-white/10 bg-primary">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
        {/* Brand + tagline */}
        <div>
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
              <Stethoscope className="h-5 w-5 text-white" />
            </div>
            <span className="font-heading text-lg font-bold text-white">{brandName}</span>
          </div>
          <p className="max-w-[340px] font-sans text-sm leading-relaxed text-white/70">{tagline}</p>
        </div>

        {/* Page sections */}
        <nav aria-label="أقسام الصفحة" className="flex flex-col gap-2">
          <h4 className="mb-1 font-heading text-sm font-bold text-white">أقسام الصفحة</h4>
          {sections.map((l) => (
            <a key={l.href} href={l.href} className={linkClass}>
              {l.label}
            </a>
          ))}
        </nav>

        {/* Account */}
        <nav aria-label="حسابك" className="flex flex-col gap-2">
          <h4 className="mb-1 font-heading text-sm font-bold text-white">حسابك</h4>
          <Link href={loginHref} className={linkClass}>
            تسجيل الدخول
          </Link>
          <Link href={registerHref} className={linkClass}>
            إنشاء حساب
          </Link>
        </nav>
      </div>

      {/* Copyright */}
      <div className="border-t border-white/10 px-4 py-4 text-center">
        <p className="font-sans text-xs text-white/50">
          © {new Date().getFullYear()} {brandName} — جميع الحقوق محفوظة
        </p>
      </div>
    </footer>
  );
}
