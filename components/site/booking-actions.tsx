"use client";

import dynamic from "next/dynamic";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { StudioDoctor } from "@/components/landing/booking-studio";
import type { PublicDoctor } from "@/components/landing/doctors-client";
import type { Paginated } from "@/lib/pagination";
import type { BookingRequest } from "./booking-host";

// The interactive ends of a clinic website: buttons that start the existing
// booking flow and the booking block itself. The flow is Arabic-only for now,
// on every site language.
//
// This file stays small on purpose. The booking flow, the "who provides this
// service" picker and the package dialog are heavy (calendar, forms,
// animation), so each is fetched only when it is needed: the flow when the
// visitor nears the booking section or starts a booking, the dialogs on click.

export type { StudioDoctor };

const loadHost = () => import("./booking-host");
const loadDialogs = () => import("@/components/landing/services-section");

const BookingHost = dynamic(loadHost, { ssr: false, loading: () => <BookingPlaceholder /> });
const ProviderPicker = dynamic(() => loadDialogs().then((m) => m.ProviderPicker), { ssr: false });
const RequestPackageDialog = dynamic(() => loadDialogs().then((m) => m.RequestPackageDialog), {
  ssr: false,
});

interface SiteBookingValue {
  clinic: { name: string; logoUrl: string | null };
  soloDoctor: StudioDoctor | null;
  /** The booking a button asked for, waiting for (or handed to) the flow. */
  request: BookingRequest | null;
  startBooking: (doctor: StudioDoctor, serviceIds?: string[]) => void;
}

const SiteBookingContext = createContext<SiteBookingValue | null>(null);

function useSiteBooking() {
  const ctx = useContext(SiteBookingContext);
  if (!ctx) throw new Error("useSiteBooking must be used inside SiteBookingProvider");
  return ctx;
}

function scrollToBooking() {
  requestAnimationFrame(() =>
    document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" })
  );
}

export function SiteBookingProvider({
  clinic,
  soloDoctor,
  children,
}: {
  clinic: { name: string; logoUrl: string | null };
  soloDoctor: StudioDoctor | null;
  children: ReactNode;
}) {
  const [request, setRequest] = useState<BookingRequest | null>(null);
  const startBooking = useCallback((doctor: StudioDoctor, serviceIds: string[] = []) => {
    setRequest((r) => ({ doctor, serviceIds, n: (r?.n ?? 0) + 1 }));
    scrollToBooking();
  }, []);
  return (
    <SiteBookingContext.Provider value={{ clinic, soloDoctor, request, startBooking }}>
      {children}
    </SiteBookingContext.Provider>
  );
}

/** Holds the booking block's place, in its rough shape, until the flow arrives. */
function BookingPlaceholder() {
  return (
    <div aria-hidden="true" className="min-h-[30rem]">
      <div className="mb-8 grid grid-cols-3 gap-1.5 rounded-[var(--radius)] border border-line p-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="bg-ink/5 h-11 rounded-[calc(var(--radius)-2px)]" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-40 rounded-[var(--radius)] border border-line" />
        ))}
      </div>
    </div>
  );
}

/** The booking steps, without a heading or band — the site section supplies those. */
export function SiteBooking({
  initialDoctors,
  isAuthenticated,
  isPatient,
  loginHref,
  registerHref,
  appointmentsHref,
}: {
  initialDoctors: Paginated<PublicDoctor> | null;
  isAuthenticated: boolean;
  isPatient: boolean;
  loginHref: string;
  registerHref: string;
  appointmentsHref?: string;
}) {
  const { clinic, soloDoctor, request } = useSiteBooking();
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  // Fetch the flow a little before the section scrolls into view, or at once
  // when the page was opened at #book.
  useEffect(() => {
    const el = box.current;
    if (!el || near) return;
    if (window.location.hash === "#book") return setNear(true);
    const io = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && setNear(true),
      { rootMargin: "900px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  return (
    <div ref={box}>
      {near || request ? (
        <BookingHost
          clinic={clinic}
          soloDoctor={soloDoctor}
          request={request}
          initialDoctors={initialDoctors}
          isAuthenticated={isAuthenticated}
          isPatient={isPatient}
          loginHref={loginHref}
          registerHref={registerHref}
          appointmentsHref={appointmentsHref}
        />
      ) : (
        <BookingPlaceholder />
      )}
    </div>
  );
}

/** Starts a booking with this doctor and brings the booking section into view. */
export function BookDoctorButton({
  doctor,
  className,
  children,
}: {
  doctor: StudioDoctor;
  className?: string;
  children: ReactNode;
}) {
  const { startBooking } = useSiteBooking();
  return (
    <button
      type="button"
      className={className}
      onPointerEnter={() => void loadHost()}
      onClick={() => startBooking(doctor)}
    >
      {children}
    </button>
  );
}

/**
 * Starts a booking for one service. A solo clinic books straight with its
 * doctor; a center first asks who should provide the service.
 */
export function BookServiceButton({
  service,
  soloDoctor,
  className,
  children,
}: {
  service: { id: string; name: string };
  soloDoctor: StudioDoctor | null;
  className?: string;
  children: ReactNode;
}) {
  const { startBooking } = useSiteBooking();
  const [picking, setPicking] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        // Start fetching what the click will need while the pointer is on its way.
        onPointerEnter={() => void (soloDoctor ? loadHost() : loadDialogs())}
        onClick={() => (soloDoctor ? startBooking(soloDoctor, [service.id]) : setPicking(true))}
      >
        {children}
      </button>
      {picking && (
        <ProviderPicker
          service={service}
          onClose={() => setPicking(false)}
          onPick={(doctor) => {
            startBooking({ ...doctor, displayName: doctor.name, services: [] }, [service.id]);
            setPicking(false);
          }}
        />
      )}
    </>
  );
}

/** Opens the package request dialog (a signed-in patient asks the clinic for it). */
export function RequestPackageButton({
  pkg,
  canRequest,
  loginHref,
  className,
  children,
}: {
  pkg: {
    id: string;
    name: string;
    categoryName: string;
    description: string | null;
    terms: string | null;
    includes: string[];
    price: number;
    validityDays: number;
    branches: { id: string; name: string }[];
  };
  canRequest: boolean;
  loginHref: string;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        onPointerEnter={() => void loadDialogs()}
        onClick={() => setOpen(true)}
      >
        {children}
      </button>
      {open && (
        <RequestPackageDialog
          pkg={pkg}
          canRequest={canRequest}
          loginHref={loginHref}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
