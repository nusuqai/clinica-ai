"use client";

import { CalendarPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import {
  recordView,
  SAMPLE_ACCOUNT,
  visitView,
  type PackageView,
  type RecordView,
  type VisitView,
} from "@/lib/website/account";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { signOut } from "@/server/actions/auth";
import {
  cancelAppointmentAction,
  myPastVisitsPageAction,
  myRecordsPageAction,
} from "@/server/actions/patient";
import { defineDesign, type SectionProps } from "../define";
import {
  formatNumber,
  Section,
  SECTION_DEFAULTS,
  sectionFields,
  type SectionConfig,
} from "../sections/shared";
import { A, useSite } from "../site-root";
import { FormButton } from "./form";

interface Config extends SectionConfig {
  layout: "tabs" | "side" | "page";
  showRecords: boolean;
  showPackages: boolean;
  emptyText: L10n;
}

const LINK =
  "inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-4";

/** The patient's visits, records and packages, on the clinic's own website. */
function AccountHome({ config: c }: SectionProps<Config>) {
  const { locale, live } = useSite();
  const account = live?.account ?? SAMPLE_ACCOUNT;
  const radius = c.radius;
  const [first, ...later] = account.upcoming;

  const upcoming = first ? (
    <div className="space-y-5">
      <NextVisit key={first.id} visit={first} radius={radius} />
      {later.length > 0 && (
        <ul className="border-t border-border">
          {later.map((v) => (
            <VisitRow key={v.id} visit={v} />
          ))}
        </ul>
      )}
    </div>
  ) : (
    <div
      className="flex flex-wrap items-center justify-between gap-5 border border-border bg-surface p-6 md:p-8"
      style={{ borderRadius: radius }}
    >
      <p className="text-[length:var(--step-1)]">{t(c.emptyText, locale)}</p>
      <A
        href="/book"
        className="inline-flex min-h-12 items-center gap-2 bg-primary px-6 font-bold text-primary-foreground hover:bg-primary/90"
        style={{ borderRadius: radius * 0.75 }}
      >
        <CalendarPlus aria-hidden className="size-5" />
        احجز موعدًا
      </A>
    </div>
  );

  const parts: { id: string; name: string; body: ReactNode }[] = [
    { id: "upcoming", name: "المواعيد القادمة", body: upcoming },
    {
      id: "past",
      name: "الزيارات السابقة",
      body: (
        <MoreList
          first={account.past}
          radius={radius}
          empty="تظهر هنا زياراتك بعد أن تكتمل."
          load={async (page) => {
            const next = await myPastVisitsPageAction({}, page);
            return { items: next.items.map(visitView), hasMore: next.hasMore };
          }}
          row={(v) => <VisitRow key={v.id} visit={v} />}
        />
      ),
    },
  ];
  if (c.showRecords)
    parts.push({
      id: "records",
      name: "السجل العلاجي",
      body: (
        <MoreList
          first={account.records}
          radius={radius}
          empty="يظهر هنا التشخيص والعلاج بعد كل زيارة."
          load={async (page) => {
            const next = await myRecordsPageAction({}, page);
            return { items: next.items.map(recordView), hasMore: next.hasMore };
          }}
          row={(r) => <RecordRow key={r.id} record={r} />}
        />
      ),
    });
  if (c.showPackages)
    parts.push({
      id: "packages",
      name: "الباقات",
      body: account.packages.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {account.packages.map((p) => (
            <PackageCard key={p.id} pack={p} radius={radius} />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">ليست لديك باقات الآن.</p>
      ),
    });

  const [open, setOpen] = useState("upcoming");
  const shown = parts.find((p) => p.id === open) ?? parts[0];
  const side = c.layout === "side";

  return (
    <Section id="my-account" config={c}>
      <div className="mb-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <h1 className="site-heading text-[length:var(--step-4)] text-heading">
            {t(c.heading, locale)}
          </h1>
          <p className="mt-1 text-[length:var(--step-1)]">
            {live?.user?.name ?? t(c.intro, locale)}
          </p>
        </div>
        <div className="flex gap-6">
          <A href={live ? "/profile" : "#"} className={LINK}>
            بياناتي
          </A>
          <SignOut />
        </div>
      </div>
      {c.layout === "page" ? (
        <div className="space-y-14">
          {parts.map((p) => (
            <div key={p.id}>
              <h2 className="site-heading mb-5 text-[length:var(--step-3)] text-heading">
                {p.name}
              </h2>
              {p.body}
            </div>
          ))}
        </div>
      ) : (
        <div className={cn(side && "grid items-start gap-8 lg:grid-cols-[220px_1fr] lg:gap-14")}>
          <div
            role="group"
            aria-label="أقسام الحساب"
            className={cn("flex flex-wrap gap-2", side ? "lg:flex-col" : "mb-8")}
          >
            {parts.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p === shown}
                onClick={() => setOpen(p.id)}
                className={cn(
                  "min-h-11 shrink-0 px-5 text-start transition-colors [transition-duration:var(--motion-fast)]",
                  p === shown
                    ? "bg-primary font-bold text-primary-foreground"
                    : "bg-secondary text-heading hover:brightness-95"
                )}
                style={{ borderRadius: radius * 0.75 }}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div key={shown.id} className="site-fade min-h-[260px] min-w-0">
            <h2 className="sr-only">{shown.name}</h2>
            {shown.body}
          </div>
        </div>
      )}
    </Section>
  );
}

function SignOut() {
  const { live } = useSite();
  const [busy, start] = useTransition();
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => live && start(() => signOut())}
      className={LINK}
    >
      خروج
    </button>
  );
}

/** Asks once more before it cancels, in the same place. */
function Cancel({ visit }: { visit: VisitView }) {
  const { live } = useSite();
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, start] = useTransition();
  if (!visit.canCancel) return null;

  const cancel = () =>
    start(async () => {
      if (!live) return setSure(false);
      const res = await cancelAppointmentAction(visit.id).catch(() => ({
        ok: false,
        error: "انقطع الاتصال. حاول مرة أخرى.",
      }));
      if (res.ok) router.refresh();
      else setProblem(res.error ?? "لم يُلغَ الموعد. حاول مرة أخرى.");
    });

  if (!sure)
    return (
      <button
        type="button"
        onClick={() => setSure(true)}
        className="inline-flex min-h-11 items-center underline underline-offset-4"
      >
        إلغاء الموعد
      </button>
    );
  return (
    <div role="group" aria-label="تأكيد الإلغاء" className="flex flex-wrap items-center gap-x-5">
      <button
        type="button"
        autoFocus
        disabled={busy}
        onClick={cancel}
        className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
      >
        {busy ? "لحظة…" : "نعم، ألغِ الموعد"}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => setSure(false)}
        className="inline-flex min-h-11 items-center underline underline-offset-4"
      >
        تراجع
      </button>
      {problem && (
        <p role="alert" className="w-full font-bold">
          {problem}
        </p>
      )}
    </div>
  );
}

/** The visit that matters now gets the weight of the page. */
function NextVisit({ visit: v, radius }: { visit: VisitView; radius: number }) {
  return (
    <article
      data-tone="gradient-brand"
      className="p-6 text-text md:p-9"
      style={{ borderRadius: radius * 1.4 }}
    >
      <p>موعدك القادم، {v.status}</p>
      <h3 className="site-heading mt-2 text-[length:var(--step-4)] text-heading">{v.day}</h3>
      <p className="text-[length:var(--step-2)] font-bold text-heading">{v.time}</p>
      <p className="mt-5 text-[length:var(--step-1)]">
        {[v.doctor, v.services || v.specialty, v.branch && `فرع ${v.branch}`]
          .filter(Boolean)
          .join("، ")}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-7">
        <A
          href={v.href}
          className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
        >
          التفاصيل
        </A>
        <Cancel visit={v} />
      </div>
    </article>
  );
}

function VisitRow({ visit: v }: { visit: VisitView }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b border-border py-4">
      <div>
        <p className="text-[length:var(--step-1)] font-bold text-heading">
          {[v.day, v.time].filter(Boolean).join("، ")}
        </p>
        <p>{[v.doctor, v.services || v.specialty, v.branch].filter(Boolean).join("، ")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-6">
        <span className="text-muted-foreground">{v.status}</span>
        <Cancel visit={v} />
        <A href={v.href} className={LINK}>
          التفاصيل
        </A>
      </div>
    </li>
  );
}

function RecordRow({ record: r }: { record: RecordView }) {
  const rows = [
    ["الشكوى", r.complaint],
    ["التشخيص", r.diagnosis],
    ["ملاحظات الطبيب", r.notes],
    ["موعد المتابعة", r.followUp],
  ].filter(([, value]) => value);
  return (
    <li className="border-b border-border py-5">
      <h3 className="site-heading text-[length:var(--step-1)] text-heading">
        {[r.day, r.doctor].join("، ")}
      </h3>
      <dl className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt className="text-muted-foreground">{name}</dt>
            <dd className="whitespace-pre-wrap text-heading">{value}</dd>
          </div>
        ))}
        {r.procedures.length > 0 && (
          <div>
            <dt className="text-muted-foreground">الإجراءات</dt>
            {r.procedures.map((p, i) => (
              <dd key={i} className="text-heading">
                {p}
              </dd>
            ))}
          </div>
        )}
        {r.medicines.length > 0 && (
          <div>
            <dt className="text-muted-foreground">الروشتة</dt>
            {r.medicines.map((m, i) => (
              <dd key={i}>
                <span className="font-bold text-heading">{m.name}</span>
                {m.how && <span className="block">{m.how}</span>}
              </dd>
            ))}
          </div>
        )}
      </dl>
    </li>
  );
}

function PackageCard({ pack: p, radius }: { pack: PackageView; radius: number }) {
  return (
    <li
      className={cn("border border-border bg-surface p-6", !p.active && "text-muted-foreground")}
      style={{ borderRadius: radius }}
    >
      <h3 className="site-heading text-[length:var(--step-2)] text-heading">{p.name}</h3>
      <p>{[p.state, p.unpaid && "لم تُدفع بعد", p.branch].filter(Boolean).join("، ")}</p>
      <ul className="mt-5 space-y-4">
        {p.credits.map((credit) => (
          <li key={credit.id}>
            <div className="mb-1.5 flex justify-between gap-4">
              <span>{credit.name}</span>
              <span className="font-bold text-heading">
                باقي {formatNumber(credit.left, "ar")} من {formatNumber(credit.total, "ar")}
              </span>
            </div>
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${credit.total ? (credit.left / credit.total) * 100 : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </li>
  );
}

/** A list whose first page came with the website; the rest comes when asked for. */
function MoreList<T>({
  first,
  radius,
  empty,
  load,
  row,
}: {
  first: { items: T[]; hasMore: boolean };
  radius: number;
  empty: string;
  load: (page: number) => Promise<{ items: T[]; hasMore: boolean }>;
  row: (item: T) => ReactNode;
}) {
  const [list, setList] = useState({ ...first, page: 1 });
  const [failed, setFailed] = useState(false);
  const [busy, start] = useTransition();
  useEffect(() => setList({ ...first, page: 1 }), [first]);
  if (!list.items.length) return <p className="text-muted-foreground">{empty}</p>;

  const more = () =>
    start(async () => {
      try {
        const next = await load(list.page + 1);
        setFailed(false);
        setList({
          items: [...list.items, ...next.items],
          hasMore: next.hasMore,
          page: list.page + 1,
        });
      } catch {
        setFailed(true);
      }
    });

  return (
    <>
      <ul className="border-t border-border">{list.items.map(row)}</ul>
      {list.hasMore && (
        <FormButton
          look="outline"
          radius={radius * 0.75}
          disabled={busy}
          className="mt-6"
          onClick={more}
        >
          {busy ? "لحظة…" : "عرض الأقدم"}
        </FormButton>
      )}
      {failed && (
        <p role="alert" className="mt-3">
          لم تُحمّل بقية القائمة. حاول مرة أخرى.
        </p>
      )}
    </>
  );
}

export const accountHome = defineDesign<Config>({
  id: "account-home",
  name: "حساب المريض",
  description: "مواعيد المريض وزياراته وسجله العلاجي وباقاته. لا يراها إلا صاحبها بعد الدخول.",
  Component: AccountHome,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "حسابي", en: "My account" },
    intro: { ar: "اسم المريض", en: "Patient name" },
    layout: "tabs",
    showRecords: true,
    showPackages: true,
    emptyText: { ar: "لا توجد مواعيد قادمة.", en: "You have no coming visits." },
    paddingY: 72,
  },
  variants: [
    { id: "tabs", name: "أقسام بأزرار", config: {} },
    { id: "side", name: "قائمة جانبية", config: { layout: "side" } },
    { id: "page", name: "كل شيء في صفحة واحدة", config: { layout: "page" } },
  ],
  fields: sectionFields<Config>([
    { type: "text", key: "emptyText", label: "حين لا توجد مواعيد", group: "content" },
    { type: "boolean", key: "showRecords", label: "السجل العلاجي", group: "content" },
    { type: "boolean", key: "showPackages", label: "الباقات", group: "content" },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "tabs", label: "أقسام بأزرار" },
        { value: "side", label: "قائمة جانبية" },
        { value: "page", label: "صفحة واحدة" },
      ],
    },
  ]),
});
