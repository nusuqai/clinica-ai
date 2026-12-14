"use client";

import { useEffect, useRef } from "react";
import {
  BookingStudioProvider,
  BookingStudioSection,
  useBookingStudio,
  type StudioDoctor,
} from "@/components/landing/booking-studio";
import type { PublicDoctor } from "@/components/landing/doctors-client";
import type { Paginated } from "@/lib/pagination";

// The booking flow itself (components/landing/booking-studio.tsx) with its
// calendar, forms and animation code. A clinic website loads this file only
// when a visitor gets near the booking section or presses a booking button
// (see booking-actions.tsx), so the page itself stays light.

export interface BookingRequest {
  doctor: StudioDoctor;
  serviceIds: string[];
  /** Grows with every request, so the same doctor can be picked twice. */
  n: number;
}

/** Hands a booking started elsewhere on the page to the booking flow. */
function Bridge({ request }: { request: BookingRequest | null }) {
  const { startBooking } = useBookingStudio();
  const done = useRef(0);
  useEffect(() => {
    if (!request || request.n === done.current) return;
    done.current = request.n;
    startBooking(request.doctor, request.serviceIds);
  }, [request, startBooking]);
  return null;
}

export default function BookingHost({
  clinic,
  soloDoctor,
  request,
  initialDoctors,
  isAuthenticated,
  isPatient,
  loginHref,
  registerHref,
  appointmentsHref,
}: {
  clinic: { name: string; logoUrl: string | null };
  soloDoctor: StudioDoctor | null;
  request: BookingRequest | null;
  initialDoctors: Paginated<PublicDoctor> | null;
  isAuthenticated: boolean;
  isPatient: boolean;
  loginHref: string;
  registerHref: string;
  appointmentsHref?: string;
}) {
  return (
    <BookingStudioProvider clinic={clinic} initialDoctor={soloDoctor}>
      <Bridge request={request} />
      <BookingStudioSection
        bare
        initialDoctors={initialDoctors}
        isAuthenticated={isAuthenticated}
        isPatient={isPatient}
        loginHref={loginHref}
        registerHref={registerHref}
        appointmentsHref={appointmentsHref}
      />
    </BookingStudioProvider>
  );
}
