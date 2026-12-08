"use client";

import { useEffect, useState } from "react";
import { Phone, Calendar, Search, Users } from "lucide-react";
import type { Paginated } from "@/lib/pagination";
import { publicDoctorsPageAction } from "@/server/actions/patient";
import { useLoadMore } from "@/hooks/use-load-more";
import { Spinner } from "@/components/ui/spinner";
import { toStudioDoctor, useBookingStudio } from "./booking-studio";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { Input } from "@/components/ui/input";
import { practitionerName } from "@/lib/doctor-title";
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

export type PublicDoctor = Awaited<ReturnType<typeof publicDoctorsPageAction>>["items"][number];

interface Props {
  /** First page of the clinic's active doctors (no filters). */
  initial: Paginated<PublicDoctor>;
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
  initial,
  specialties,
  isAuthenticated,
  isPatient,
  appointmentsHref,
  loginHref,
  registerHref,
}: Props) {
  const { startBooking, clinic } = useBookingStudio();

  // Filters are local state (not the URL — that would re-render the whole
  // landing page); the database applies them and pages the result.
  const [specialtyId, setSpecialtyId] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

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

  const filters = { query: query || undefined, specialtyId: specialtyId || undefined };
  const {
    items: doctors,
    total,
    hasMore,
    loading,
    error,
    loadMore,
  } = useLoadMore(
    initial,
    (page) => publicDoctorsPageAction(filters, page),
    JSON.stringify(filters)
  );
  const pills = [{ id: "", name: "الكل" }, ...specialties];

  // The doctor in front of the deck; back to the first one when the filters change.
  const filterKey = JSON.stringify(filters);
  const [deckIdx, setDeckIdx] = useState(0);
  useEffect(() => setDeckIdx(0), [filterKey]);
  const current = doctors[Math.min(deckIdx, doctors.length - 1)] ?? null;
  const activeSpecialty = specialties.find((sp) => sp.id === specialtyId) ?? null;

  const renderCard = (doctor: PublicDoctor, idx: number, interactive: boolean) => {
    const shown = doctor.services.slice(0, 4);
    const more = doctor.services.length - shown.length;
    const photo = doctorPhoto(doctor.sex, doctor.profile.avatarUrl);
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

        {/* Specialty filter + name search — applied in the database */}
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
              placeholder="ابحث باسم الطبيب..."
              className="h-auto rounded-xl bg-surface py-3 pe-4 ps-10 text-text placeholder:text-text/40 focus-visible:border-accent focus-visible:ring-accent/20"
            />
          </div>
        </div>

        {/* Empty state */}
        {doctors.length === 0 &&
          (loading ? (
            <div className="flex justify-center py-16">
              <Spinner className="text-accent" />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-[18px] border border-dashed border-border bg-surface py-16 text-center">
              <p className="font-sans text-text/50">
                {query ? "لا يوجد طبيب بهذا الاسم" : "لا يوجد أطباء في هذا التخصص حالياً"}
              </p>
            </div>
          ))}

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
                wrap={!hasMore}
                onReachEnd={loadMore}
                label="الأطباء"
              />
              {error && (
                <div className="mt-3 text-center">
                  <Button variant="link" onClick={loadMore} className="h-auto p-0 text-sm">
                    تعذّر تحميل المزيد — إعادة المحاولة
                  </Button>
                </div>
              )}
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
