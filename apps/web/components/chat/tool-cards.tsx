"use client";

import {
  Stethoscope,
  CalendarClock,
  CheckCircle2,
  XCircle,
  CalendarCheck,
  ListChecks,
  BarChart3,
  Wrench,
  Package,
  Sparkles,
} from "lucide-react";
import { AppointmentStatus } from "@prisma/client";
import type { ClientToolCall } from "./types";
import { Alert } from "@/components/ui/alert";
import { formatFee } from "@clinica/core/lib/currency";

// ── shared layout ────────────────────────────────────────────────────────────

function CardShell({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-1.5 overflow-hidden rounded-xl border border-border bg-card text-start">
      <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-3 py-2">
        <span className="text-accent">{icon}</span>
        <span className="font-heading text-xs font-semibold text-foreground">{title}</span>
      </div>
      <div className="space-y-2 p-3">{children}</div>
    </div>
  );
}

function ErrorCard({ message }: { message: string }) {
  return (
    <Alert
      variant="destructive"
      className="mt-1.5 items-center border-transparent px-3 py-2 text-xs text-red-600"
    >
      <XCircle className="h-4 w-4 flex-shrink-0" />
      <span>{message}</span>
    </Alert>
  );
}

const STATUS_AR: Record<string, string> = {
  [AppointmentStatus.PENDING]: "قيد الانتظار",
  [AppointmentStatus.CONFIRMED]: "مؤكد",
  [AppointmentStatus.CANCELLED]: "ملغى",
  [AppointmentStatus.COMPLETED]: "مكتمل",
  [AppointmentStatus.NO_SHOW]: "لم يحضر",
};

function StatusPill({ status }: { status: string }) {
  const color =
    status === AppointmentStatus.CONFIRMED || status === AppointmentStatus.COMPLETED
      ? "bg-green-100 text-green-700"
      : status === AppointmentStatus.CANCELLED || status === AppointmentStatus.NO_SHOW
        ? "bg-red-100 text-red-600"
        : "bg-amber-100 text-amber-700";
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${color}`}>
      {STATUS_AR[status] ?? status}
    </span>
  );
}

// ── individual cards ─────────────────────────────────────────────────────────

type R = Record<string, unknown>;

function DoctorListCard({ result }: { result: R }) {
  const doctors = (result.doctors as R[]) ?? [];
  const more = typeof result.total === "number" ? result.total - doctors.length : 0;
  return (
    <CardShell icon={<Stethoscope className="h-4 w-4" />} title="الأطباء">
      {doctors.length === 0 && (
        <p className="text-xs text-muted-foreground">لا يوجد أطباء مطابقون.</p>
      )}
      {doctors.map((d, i) => (
        <div key={i} className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-foreground">{String(d.name)}</p>
            <p className="text-[11px] text-muted-foreground">{String(d.specialty)}</p>
          </div>
          {d.fee != null && (
            <span className="text-[11px] font-medium text-accent">{formatFee(d.fee)}</span>
          )}
        </div>
      ))}
      {result.hasMore === true && more > 0 && (
        <p className="text-[11px] text-muted-foreground">و{more} آخرون</p>
      )}
    </CardShell>
  );
}

function SlotsCard({ result }: { result: R }) {
  // Order-based (queue) day: show remaining capacity + live position, not slots.
  if (result.mode === "order") {
    return (
      <CardShell
        icon={<CalendarClock className="h-4 w-4" />}
        title={`الدور المتاح${result.date ? ` — ${result.date}` : ""}`}
      >
        {!!result.doctorName && (
          <p className="text-[11px] text-muted-foreground">
            {String(result.doctorName)} — نظام الدور
          </p>
        )}
        {result.available ? (
          <div className="space-y-0.5 text-xs text-foreground">
            <p>
              رقم دورك القادم: <span className="font-medium">{String(result.nextOrderNumber)}</span>
            </p>
            {result.remaining != null && (
              <p className="text-[11px] text-muted-foreground">
                الأماكن المتبقية اليوم: {String(result.remaining)}
              </p>
            )}
            {result.currentOrder != null && (
              <p className="text-[11px] text-muted-foreground">
                يُخدم الآن الدور رقم: {String(result.currentOrder)}
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">اكتمل عدد الحجوزات لهذا اليوم.</p>
        )}
      </CardShell>
    );
  }

  const slots = (result.slots as R[]) ?? [];
  const branches = [
    ...new Set(
      slots
        .map((s) => s.branch)
        .filter(Boolean)
        .map(String)
    ),
  ];
  const singleBranch = branches.length === 1 ? branches[0] : null;
  return (
    <CardShell
      icon={<CalendarClock className="h-4 w-4" />}
      title={`المواعيد المتاحة${result.date ? ` — ${result.date}` : ""}`}
    >
      {!!result.doctorName && (
        <p className="text-[11px] text-muted-foreground">
          {String(result.doctorName)}
          {singleBranch ? ` — ${singleBranch}` : ""}
        </p>
      )}
      {slots.length === 0 ? (
        <p className="text-xs text-muted-foreground">لا توجد مواعيد متاحة في هذا اليوم.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {slots.map((s, i) => (
            <span
              key={i}
              className="rounded-lg border border-border bg-background px-2 py-1 text-[11px] text-foreground"
              dir="ltr"
            >
              {String(s.label ?? s.time)}
              {!singleBranch && s.branch ? ` · ${String(s.branch)}` : ""}
            </span>
          ))}
        </div>
      )}
    </CardShell>
  );
}

function AppointmentCard({ result }: { result: R }) {
  // Booking/reschedule now return start+end; keep `time` as a fallback.
  const timeText =
    result.startTime && result.endTime
      ? `${String(result.startTime)} – ${String(result.endTime)}`
      : String(result.time ?? "");
  return (
    <CardShell icon={<CalendarCheck className="h-4 w-4" />} title="تفاصيل الموعد">
      <div className="space-y-1 text-xs text-foreground">
        {!!result.doctorName && (
          <p>
            الطبيب: <span className="font-medium">{String(result.doctorName)}</span>
            {!!result.specialty && (
              <span className="text-muted-foreground"> — {String(result.specialty)}</span>
            )}
          </p>
        )}
        {!!result.branch && (
          <p>
            الفرع: <span className="font-medium">{String(result.branch)}</span>
          </p>
        )}
        {!!result.date && (
          <p dir="ltr" className="text-start">
            {String(result.date)}
            {timeText ? ` — ${timeText}` : ""}
          </p>
        )}
        {result.bookingType === "day" && (
          <p>
            الوقت:{" "}
            {result.scheduledTime ? (
              <span className="font-medium" dir="ltr">
                {String(result.scheduledTime)}
              </span>
            ) : (
              <span className="text-amber-700">سيتواصل معك فريق العيادة لتحديد الوقت المناسب</span>
            )}
          </p>
        )}
        {result.bookingType === "order" && result.orderNumber != null && (
          <p>
            رقم الدور: <span className="font-medium">{String(result.orderNumber)}</span>
            {result.currentOrder != null && (
              <span className="text-muted-foreground">
                {" "}
                (يُخدم الآن: {String(result.currentOrder)}
                {result.estimatedWaitMin != null &&
                  ` · انتظار ~${String(result.estimatedWaitMin)} د`}
                )
              </span>
            )}
          </p>
        )}
        {Array.isArray(result.services) && (result.services as R[]).length > 0 && (
          <div className="space-y-0.5 pt-0.5">
            {(result.services as R[]).map((s, i) => (
              <p key={i} className="flex flex-wrap justify-between gap-x-2">
                <span>
                  {String(s.name)}
                  {!!s.quantity && (
                    <span className="text-muted-foreground"> · {String(s.quantity)}</span>
                  )}
                  {!!s.offer && <span className="text-accent"> · {String(s.offer)}</span>}
                </span>
                <span className="font-medium">{String(s.price ?? "")}</span>
              </p>
            ))}
            {result.estimatedTotal != null && (result.services as R[]).length > 1 && (
              <p className="flex justify-between border-t border-border pt-0.5 font-medium">
                <span>الإجمالي التقديري</span>
                <span>{String(result.estimatedTotal)}</span>
              </p>
            )}
          </div>
        )}
        {!!result.status && (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground">الحالة:</span>
            <StatusPill status={String(result.status)} />
          </div>
        )}
      </div>
    </CardShell>
  );
}

function ServicesCard({ result }: { result: R }) {
  const services = (result.services as R[] | undefined) ?? (result.id ? [result] : []);
  if (services.length === 0) return null;
  return (
    <CardShell icon={<Sparkles className="h-4 w-4" />} title="الخدمات">
      {services.slice(0, 8).map((s, i) => {
        const offer = s.offer as R | null;
        return (
          <div key={i} className="text-xs">
            <p className="flex flex-wrap justify-between gap-x-2">
              <span className="font-medium text-foreground">{String(s.name)}</span>
              <span
                className={
                  offer?.priceAfterOffer ? "text-muted-foreground line-through" : "text-foreground"
                }
              >
                {String(s.price ?? "")}
              </span>
            </p>
            {!!offer && (
              <p className="flex flex-wrap justify-between gap-x-2 text-accent">
                <span>{String(offer.label)}</span>
                {!!offer.priceAfterOffer && (
                  <span className="font-medium">{String(offer.priceAfterOffer)}</span>
                )}
              </p>
            )}
          </div>
        );
      })}
      {services.length > 8 && (
        <p className="text-[11px] text-muted-foreground">و{services.length - 8} خدمة أخرى</p>
      )}
    </CardShell>
  );
}

function PackagesCard({ result }: { result: R }) {
  const packages = (result.packages as R[]) ?? [];
  if (packages.length === 0) return null;
  return (
    <CardShell icon={<Package className="h-4 w-4" />} title="الباقات">
      {packages.map((p, i) => {
        const offer = p.offer as R | null;
        return (
          <div key={i} className="text-xs">
            <p className="flex flex-wrap justify-between gap-x-2">
              <span className="font-medium text-foreground">{String(p.name)}</span>
              <span className={offer ? "text-muted-foreground line-through" : ""}>
                {String(p.price)}
              </span>
            </p>
            {!!offer && (
              <p className="flex justify-between text-accent">
                <span>{String(offer.label)}</span>
                <span className="font-medium">{String(offer.priceAfterOffer)}</span>
              </p>
            )}
            <p className="text-muted-foreground">
              {((p.includes as string[]) ?? []).join(" + ")} · {String(p.validityDays)} يوماً
            </p>
          </div>
        );
      })}
    </CardShell>
  );
}

function MyPackagesCard({ result }: { result: R }) {
  const active = (result.active as R[]) ?? [];
  if (active.length === 0)
    return (
      <CardShell icon={<Package className="h-4 w-4" />} title="باقاتي">
        <p className="text-xs text-muted-foreground">لا توجد باقات نشطة.</p>
      </CardShell>
    );
  return (
    <CardShell icon={<Package className="h-4 w-4" />} title="باقاتي">
      {active.map((p, i) => (
        <div key={i} className="space-y-0.5 text-xs">
          <p className="font-medium text-foreground">
            {String(p.name)} <span className="text-muted-foreground">· {String(p.branch)}</span>
          </p>
          {((p.balances as R[]) ?? []).map((b, j) => (
            <p key={j} className="text-muted-foreground">
              متبقٍ <span className="font-medium text-foreground">{String(b.remaining)}</span>{" "}
              {String(b.unit)} — {String(b.covers)}
            </p>
          ))}
          <p className="text-muted-foreground">صالحة حتى {String(p.usableUntil)}</p>
        </div>
      ))}
    </CardShell>
  );
}

function AppointmentListCard({ result }: { result: R }) {
  const appts = (result.appointments as R[]) ?? [];
  return (
    <CardShell icon={<ListChecks className="h-4 w-4" />} title="المواعيد">
      {appts.length === 0 && <p className="text-xs text-muted-foreground">لا توجد مواعيد.</p>}
      {appts.map((a, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-2 border-b border-border/50 pb-1.5 last:border-0 last:pb-0"
        >
          <div>
            <p className="text-xs font-medium text-foreground">
              {String(a.doctorName ?? a.patientName ?? "")}
            </p>
            <p className="text-[11px] text-muted-foreground" dir="ltr">
              {String(a.date ?? "")}
              {a.time
                ? ` — ${String(a.time)}`
                : a.scheduledTime
                  ? ` — ${String(a.scheduledTime)}`
                  : a.bookingType === "day"
                    ? " — بانتظار تحديد الوقت"
                    : a.orderNumber != null
                      ? ` — دور رقم ${String(a.orderNumber)}`
                      : ""}
              {a.branch ? ` · ${String(a.branch)}` : ""}
            </p>
          </div>
          <StatusPill status={String(a.status)} />
        </div>
      ))}
    </CardShell>
  );
}

function StatsCard({ result }: { result: R }) {
  const entries = Object.entries(result).filter(([, v]) => typeof v === "number");
  const LABELS: Record<string, string> = {
    total: "الإجمالي",
    upcoming: "قادمة",
    completed: "مكتملة",
    cancelled: "ملغاة",
    todayCount: "اليوم",
    pendingCount: "معلّقة",
    completedCount: "مكتملة",
    totalCount: "الإجمالي",
    uniquePatientsCount: "المرضى",
    totalUsers: "المستخدمون",
    totalDoctors: "الأطباء",
    totalPatients: "المرضى",
    totalAppointments: "المواعيد",
    pendingAppointments: "معلّقة",
    confirmedAppointments: "مؤكدة",
    cancelledAppointments: "ملغاة",
    completedAppointments: "مكتملة",
    totalConversations: "المحادثات",
  };
  return (
    <CardShell icon={<BarChart3 className="h-4 w-4" />} title="الإحصائيات">
      <div className="grid grid-cols-2 gap-2">
        {entries.map(([k, v]) => (
          <div key={k} className="rounded-lg bg-muted/50 px-2 py-1.5">
            <p className="font-heading text-sm font-bold text-foreground">{String(v)}</p>
            <p className="text-[10px] text-muted-foreground">{LABELS[k] ?? k}</p>
          </div>
        ))}
      </div>
    </CardShell>
  );
}

// Friendly Arabic labels for tools that don't have a dedicated card.
const TOOL_LABELS: Record<string, string> = {
  get_current_datetime: "التحقق من التاريخ والوقت",
  add_doctor_notes: "إضافة ملاحظات الطبيب",
  list_my_patients: "عرض قائمة المرضى",
  get_my_schedule: "عرض الجدول الزمني",
  block_slot: "حجب الموعد",
  unblock_slot: "إلغاء حجب الموعد",
  create_availability_rule: "إنشاء قاعدة توفر",
  generate_slots: "إنشاء المواعيد المتاحة",
  escalate_to_human: "تحويل المحادثة إلى موظف",
  create_doctor_account: "إنشاء حساب طبيب",
  update_doctor: "تحديث بيانات الطبيب",
  set_doctor_active: "تحديث حالة تفعيل الطبيب",
  list_users: "عرض قائمة المستخدمين",
  update_user_role: "تحديث صلاحية المستخدم",
  list_doctor_rules: "عرض قواعد توفر الطبيب",
  delete_availability_rule: "حذف قاعدة التوفر",
  toggle_rule_active: "تفعيل/تعطيل قاعدة التوفر",
  list_doctor_slots: "عرض مواعيد الطبيب",
  toggle_slot_blocked: "تفعيل/تعطيل حجب الموعد",
  get_day_queue: "عرض طابور الدور",
  advance_queue: "تقديم الدور الحالي",
  set_queue_tracking: "تفعيل/إيقاف تتبّع الدور",
  mark_arrived: "تسجيل وصول المريض",
  list_referral_slots: "عرض فترات التحويل",
  refer_patient: "تحويل المريض لطبيب آخر",
  send_message_to_conversation: "إرسال رسالة للمحادثة",
  cancel_appointment: "إلغاء الموعد",
  request_package: "طلب شراء باقة",
  list_service_providers: "عرض مقدمي الخدمة",
  update_my_profile: "تحديث الملف الشخصي",
};

function GenericToolCard({ name, result }: { name: string; result: R }) {
  if (result.escalated) {
    return (
      <div className="mt-1.5 flex items-center gap-2 rounded-xl bg-accent/10 px-3 py-2 font-sans text-xs text-accent">
        <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
        <span>تم تحويل المحادثة إلى موظف بشري، سيتم التواصل معك قريباً.</span>
      </div>
    );
  }
  return (
    <CardShell icon={<Wrench className="h-4 w-4" />} title="تم التنفيذ">
      <div className="flex items-center gap-2 text-xs text-foreground">
        <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-green-600" />
        <span className="text-muted-foreground">{TOOL_LABELS[name] ?? name}</span>
      </div>
    </CardShell>
  );
}

// A broad (unfiltered) list request: the tool returned the choices the agent
// asks the user to pick from, instead of the rows.
function FilterChoicesCard({ result }: { result: R }) {
  const choices = (result.choices as R[]) ?? [];
  return (
    <CardShell icon={<Wrench className="h-4 w-4" />} title={String(result.question ?? "اختر")}>
      {choices.map((c, i) => (
        <div key={i} className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-foreground">
            {i + 1}. {String(c.label)}
          </p>
          {typeof c.count === "number" && (
            <span className="text-[11px] text-muted-foreground">{c.count}</span>
          )}
        </div>
      ))}
    </CardShell>
  );
}

// ── registry ─────────────────────────────────────────────────────────────────

const REGISTRY: Record<string, (r: R) => React.ReactNode> = {
  list_doctors: (r) => <DoctorListCard result={r} />,
  // Retired tool — kept so older messages still render.
  search_doctors_by_specialty: (r) => <DoctorListCard result={r} />,
  list_all_doctors: (r) => <DoctorListCard result={r} />,
  // Several doctors / days come back as `results`, one SlotsCard-shaped entry each.
  get_doctor_availability: (r) =>
    Array.isArray(r.results) ? (
      <>
        {(r.results as R[]).slice(0, 3).map((x, i) => (
          <SlotsCard key={i} result={x} />
        ))}
      </>
    ) : (
      <SlotsCard result={r} />
    ),
  book_appointment: (r) => <AppointmentCard result={r} />,
  book_order_appointment: (r) => <AppointmentCard result={r} />,
  reschedule_appointment: (r) => <AppointmentCard result={r} />,
  list_my_appointments: (r) => <AppointmentListCard result={r} />,
  search_services: (r) => <ServicesCard result={r} />,
  get_service: (r) => <ServicesCard result={r} />,
  list_packages: (r) => <PackagesCard result={r} />,
  list_my_packages: (r) => <MyPackagesCard result={r} />,
  list_all_appointments: (r) => <AppointmentListCard result={r} />,
  get_my_stats: (r) => <StatsCard result={r} />,
  get_dashboard_stats: (r) => <StatsCard result={r} />,
  get_patient_stats: (r) => <StatsCard result={r} />,
};

export function ToolCallCard({ call }: { call: ClientToolCall }) {
  const result = call.result ?? {};
  if (call.status === "error") {
    return <ErrorCard message={String(result.error ?? "حدث خطأ أثناء تنفيذ العملية")} />;
  }
  if (result.needsFilter) return <FilterChoicesCard result={result} />;
  const render = REGISTRY[call.name];
  return <>{render ? render(result) : <GenericToolCard name={call.name} result={result} />}</>;
}
