"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Phone, Calendar, Search, Sparkles, Users, X } from "lucide-react";
import type { publicDoctorDirectoryAction } from "@/server/actions/patient";
import { searchDoctors, type DoctorMatch } from "@clinica/core/lib/doctor-search";
import { toStudioDoctor, useBookingStudio } from "./booking-studio";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { Input } from "@/components/ui/input";
import { practitionerName } from "@clinica/core/lib/doctor-title";
import {
  CARD_FOOTER,
  CARD_SHELL,
  SEGMENTED_GROUP,
  SEGMENTED_ITEM,
  SHOWCASE_GRID,
  SUMMARY_BG,
  doctorPhoto,
  SectionIntro,
  pad2,
} from "./landing-ui";
import { CardDeck } from "./card-deck";
import { SummaryCard } from "./summary-card";

export type PublicDoctor = Awaited<ReturnType<typeof publicDoctorDirectoryAction>>[number];

/** Label for the "matched in …" hint on a card found by something other than its name. */
const REASON_LABEL: Record<NonNullable<DoctorMatch<PublicDoctor>["reason"]>["field"], string> = {
  specialty: "التخصص",
  service: "خدمة",
  expertise: "مجالات الخبرة",
  qualification: "المؤهلات",
  phone: "الهاتف",
};

interface Props {
  /** Every active doctor of the clinic — filtered and searched in the browser. */
  doctors: PublicDoctor[];
  /** Specialties that have active doctors — the filter pills. */
  specialties: { id: string; name: string; count?: number }[];
  isAuthenticated: boolean;
  isPatient: boolean;
  /** Patient's appointments URL, threaded to the booking modal's success link. */
  appointmentsHref?: string;
  /** Auth links for the booking modal's "sign in to continue" state. */
  loginHref?: string;
  registerHref?: string;
}

/** ToggleGroup value standing in for the "all specialties" pill. */
const ALL = "all";

export function DoctorsClient({
  doctors: allDoctors,
  specialties,
  isAuthenticated,
  isPatient,
  appointmentsHref,
  loginHref,
  registerHref,
}: Props) {
  const { startBooking, clinic } = useBookingStudio();

  // Filters are local state (not the URL — that would re-render the whole
  // landing page). The page holds every active doctor, so filtering and the
  // search (lib/doctor-search) run right here: instant, no request per key.
  const [specialtyId, setSpecialtyId] = useState("");
  const [search, setSearch] = useState("");
  // Typing stays responsive; the deck re-renders a beat behind if needed.
  const query = useDeferredValue(search.trim());

  // A specialty card elsewhere on the page links to #specialty=<id>: select that
  // specialty and bring the doctors block into view. The hash is then reset to
  // #doctors so clicking the same card again still fires hashchange.
  useEffect(() => {
    const applyHash = () => {
      const match = window.location.hash.match(/^#specialty=([0-9a-f-]{36})$/i);
      if (!match) return;
      const id = match[1];
      if (!specialties.some((s) => s.id === id)) return;
      setSpecialtyId(id);
      setSearch("");
      history.replaceState(null, "", "#doctors");
      document.getElementById("doctors")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    applyHash(); // a shared link that already carries the hash
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [specialties]);

  // Search first, over every specialty — so an empty result can still say
  // "found in other specialties" — then narrow to the picked specialty.
  const allMatches = useMemo(() => searchDoctors(allDoctors, query), [allDoctors, query]);
  const matches = useMemo(
    () =>
      specialtyId ? allMatches.filter((m) => m.doctor.specialtyId === specialtyId) : allMatches,
    [allMatches, specialtyId]
  );
  const doctors = useMemo(() => matches.map((m) => m.doctor), [matches]);
  const reasons = useMemo(() => new Map(matches.map((m) => [m.doctor.id, m.reason])), [matches]);
  const total = doctors.length;
  const elsewhere = specialtyId && total === 0 ? allMatches.length : 0;
  const pills = [{ id: "", name: "الكل" }, ...specialties];

  // The doctor in front of the deck; back to the first one when the filters change.
  const filterKey = `${specialtyId}|${query}`;
  const [deckIdx, setDeckIdx] = useState(0);
  useEffect(() => setDeckIdx(0), [filterKey]);
  const current = doctors[Math.min(deckIdx, doctors.length - 1)] ?? null;
  const activeSpecialty = specialties.find((sp) => sp.id === specialtyId) ?? null;

  const renderCard = (doctor: PublicDoctor, idx: number, interactive: boolean) => {
    const shown = doctor.services.slice(0, 4);
    const more = doctor.services.length - shown.length;
    const photo = doctorPhoto(doctor.sex, doctor.profile.avatarUrl);
    const reason = reasons.get(doctor.id);
    return (
      <article className={CARD_SHELL}>
        {/* Identity band: photo (own or placeholder by sex), else the clinic's logo */}
        <div className="group/photo relative flex h-56 shrink-0 items-center justify-center overflow-hidden bg-primary">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- avatars live on external storage
            <img
              src={photo}
              alt={practitionerName(doctor.profile.fullName, doctor.title)}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover/photo:scale-105 motion-reduce:transition-none"
            />
          ) : (
            <>
              <div
                aria-hidden="true"
                className="absolute h-40 w-40 rounded-full border border-white/10"
              />
              <div
                aria-hidden="true"
                className="absolute h-60 w-60 rounded-full border border-white/[0.06]"
              />
              <ClinicLogo
                src={clinic.logoUrl}
                name={clinic.name}
                className="relative mb-12 h-[72px] w-[72px] rounded-2xl bg-surface ring-4 ring-white/10"
                fallbackClassName="rounded-2xl [&_svg]:h-8 [&_svg]:w-8"
              />
            </>
          )}
          <span className="absolute end-4 top-3.5 z-10 rounded-md bg-white/85 px-2 py-0.5 font-heading text-xs font-semibold tabular-nums text-primary">
            {pad2(idx + 1)}
          </span>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-primary/95 via-primary/65 to-transparent px-5 pb-3.5 pt-12">
            <h3 className="truncate font-heading text-xl font-semibold text-white">
              {practitionerName(doctor.profile.fullName, doctor.title)}
            </h3>
            <p className="truncate font-sans text-xs text-accent">{doctor.specialty}</p>
          </div>
        </div>

        {/* Dossier */}
        <div className="flex flex-1 flex-col px-[22px] pb-5 pt-4">
          {reason && (
            <p className="mb-3 flex min-w-0 items-center gap-1.5 rounded-lg bg-accent/10 px-2.5 py-1.5 font-sans text-xs text-heading">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="shrink-0 font-semibold">
                يطابق بحثك — {REASON_LABEL[reason.field]}:
              </span>
              <span className="min-w-0 truncate">{reason.text}</span>
            </p>
          )}
          {shown.length > 0 && (
            <ul className="divide-y divide-border border-y border-border">
              {shown.map((service, i) => (
                <li
                  key={`${i}-${service}`}
                  className="flex items-baseline gap-2 py-2.5 text-[13px]"
                >
                  <span className="font-heading text-[11px] font-semibold tabular-nums text-accent">
                    {pad2(i + 1)}
                  </span>
                  <span className="min-w-0 truncate font-medium text-text">{service}</span>
                </li>
              ))}
              {more > 0 && <li className="py-2.5 text-[13px] text-text/50">{`+${more}`}</li>}
            </ul>
          )}
          {doctor.profile.phone && (
            <div className="mt-3 flex items-center gap-2 text-text/60">
              <Phone className="h-4 w-4 shrink-0 text-accent" />
              <span className="font-sans text-sm" dir="ltr">
                {doctor.profile.phone}
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={CARD_FOOTER}>
          <div className="flex items-center gap-1.5 text-text/60">
            <Calendar className="h-4 w-4 shrink-0 text-accent" />
            <span className="font-heading text-xs font-semibold tabular-nums">
              {doctor._count.appointments} موعد مكتمل
            </span>
          </div>
          <Button
            tabIndex={interactive ? undefined : -1}
            onClick={() => startBooking(toStudioDoctor(doctor))}
            className="h-auto shrink-0 rounded-xl px-4 py-2.5 text-[13px] font-semibold hover:bg-accent"
          >
            احجز موعد
          </Button>
        </div>
      </article>
    );
  };

  return (
    <div id="doctors">
      <div>
        <SectionIntro
          index={1}
          kicker="الأطباء"
          title="أطباؤنا المتخصصون"
          description="اختر التخصص ثم الطبيب لحجز موعدك"
        />

        {/* Specialty filter + smart search — both run in the browser */}
        <div className="mb-7 flex flex-col gap-3.5 lg:flex-row lg:items-start lg:justify-between">
          {/* Radix can't select an empty value, so "الكل" (id "") maps to ALL. */}
          <ToggleGroup
            type="single"
            value={specialtyId || ALL}
            onValueChange={(v) => v && setSpecialtyId(v === ALL ? "" : v)}
            className={SEGMENTED_GROUP}
          >
            {pills.map((spec) => (
              <ToggleGroupItem key={spec.id} value={spec.id || ALL} className={SEGMENTED_ITEM}>
                {spec.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="relative w-full lg:max-w-xs">
            <Search className="absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text/40" />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم أو التخصص أو الخدمة..."
              aria-label="ابحث عن طبيب بالاسم أو التخصص أو الخدمة"
              className="h-auto rounded-xl bg-surface py-3 pe-10 ps-10 text-text placeholder:text-text/40 focus-visible:border-accent focus-visible:ring-accent/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="مسح البحث"
                className="absolute end-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-text/40 transition-colors hover:bg-background hover:text-text"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Empty state */}
        {doctors.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-[18px] border border-dashed border-border bg-surface px-6 py-16 text-center">
            <p className="font-sans text-text/60">
              {query ? `لا توجد نتائج لـ «${query}»` : "لا يوجد أطباء في هذا التخصص حالياً"}
            </p>
            {query && elsewhere > 0 ? (
              <Button
                variant="outline"
                onClick={() => setSpecialtyId("")}
                className="h-auto rounded-xl px-4 py-2 text-[13px]"
              >
                {`عرض ${elsewhere} ${elsewhere === 1 ? "نتيجة" : "نتائج"} في كل التخصصات`}
              </Button>
            ) : (
              query && (
                <p className="font-sans text-xs text-text/45">
                  جرّب اسم الطبيب أو التخصص أو الخدمة، مثل «أسنان» أو «تقويم»
                </p>
              )
            )}
          </div>
        )}

        {/* Deck + summary */}
        {doctors.length > 0 && current && (
          <div className={SHOWCASE_GRID}>
            <div>
              <CardDeck
                items={doctors}
                index={deckIdx}
                onIndexChange={setDeckIdx}
                getKey={(d) => d.id}
                renderCard={renderCard}
                label="الأطباء"
              />
            </div>
            <SummaryCard
              image={SUMMARY_BG}
              icon={Users}
              chip={activeSpecialty ? "التخصص الحالي" : "فريقنا الطبي"}
              countLabel={`${total} طبيب`}
              title={activeSpecialty ? activeSpecialty.name : "أطباؤنا المتخصصون"}
              description="اختر التخصص ثم الطبيب لحجز موعدك"
              stats={[
                { value: String(total), label: "أطباء" },
                { value: String(current.services.length), label: "خدمة للطبيب" },
                { value: `${current._count.appointments}`, label: "موعد مكتمل" },
              ]}
              current={{
                label: "الطبيب المعروض حالياً",
                name: practitionerName(current.profile.fullName, current.title),
                index: Math.min(deckIdx, doctors.length - 1),
                total,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
