import type { SiteDoctor, SiteService } from "@/lib/website/types";
import {
  getAvailableDaysAction,
  getAvailableSlotsAction,
  getOrderBookingInfoAction,
} from "@/server/actions/patient";

/** Where the booking steps read free times from: the clinic's calendar, or samples. */

export interface Ask {
  doctorId: string;
  serviceIds: string[];
  branchId: string | null;
}
export interface FreeDay {
  /** YYYY-MM-DD */
  date: string;
  /** An exact time is chosen. Otherwise the day itself is booked. */
  timed: boolean;
}
/** What can be booked on a day. */
export interface Free {
  id: string;
  /** An exact time, as the clinic's clock reads it, kept in UTC. */
  at: string | null;
  /** How the visit is ordered on a day without exact times. */
  turn:
    { kind: "order"; number: number; expected: string | null } | { kind: "arrival" | "day" } | null;
}
export interface BookingSource {
  days: (ask: Ask) => Promise<FreeDay[]>;
  free: (ask: Ask, day: FreeDay) => Promise<Free[]>;
}

export const clinicCalendar: BookingSource = {
  days: async ({ doctorId, serviceIds, branchId }) =>
    (await getAvailableDaysAction(doctorId, serviceIds, branchId)).map(({ date, mode }) => ({
      date,
      timed: mode === "SLOT_BASED",
    })),
  free: async ({ doctorId, serviceIds, branchId }, { date, timed }) => {
    if (timed)
      return (await getAvailableSlotsAction(doctorId, date, serviceIds, branchId)).map((s) => ({
        id: s.id,
        at: s.startTime,
        turn: null,
      }));
    const info = await getOrderBookingInfoAction(doctorId, date, serviceIds, branchId);
    if (!info?.available) return [];
    return [
      {
        id: date,
        at: null,
        turn:
          info.mode === "order"
            ? { kind: "order", number: info.nextOrderNumber, expected: info.expectedTime }
            : { kind: info.mode },
      },
    ];
  },
};

const SAMPLE_TIMES = ["10:00", "10:30", "12:00", "13:30", "17:00", "18:30", "19:00", "20:30"];

export const sampleCalendar: BookingSource = {
  days: async () =>
    Array.from({ length: 14 }, (_, i) => {
      const day = new Date();
      day.setDate(day.getDate() + i);
      return { date: day.toLocaleDateString("en-CA"), timed: true };
    }),
  free: async (_, { date }) =>
    SAMPLE_TIMES.map((time) => ({ id: `${date} ${time}`, at: `${date}T${time}:00Z`, turn: null })),
};

/** The doctor's own list when the clinic keeps one, else everything in the specialty. */
export const provides = (d: SiteDoctor, s: SiteService) =>
  d.serviceIds ? d.serviceIds.includes(s.id) : d.specialtyId === s.specialtyId;

// ─── Going to sign in and coming back ──────────────────────────────────────────

const KEPT = "site-booking";

/** The choices, kept in this browser tab while the patient signs in. */
export interface KeptBooking extends Ask {
  date: string;
  freeId: string;
  notes: string;
}

export function keepBooking(choice: KeptBooking) {
  sessionStorage.setItem(KEPT, JSON.stringify(choice));
  // Read once by the sign-in actions, to return here instead of the account page.
  document.cookie = "after_sign_in=/book; path=/; max-age=3600; samesite=lax";
}

export function takeKeptBooking(): KeptBooking | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEPT) ?? "null");
    sessionStorage.removeItem(KEPT);
    return kept;
  } catch {
    return null;
  }
}
