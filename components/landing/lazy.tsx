"use client";

import dynamic from "next/dynamic";

// The interactive parts of the older shared clinic landing page and of the
// patient area, each split into its own chunk.
//
// Why: a clinic's website (components/site) is served from the same address as
// the older landing, so whatever that landing imports directly is sent to every
// website visitor as well: the booking flow, the chat and its realtime code,
// the calendars. Imported through this file, a part is downloaded only by a
// page that actually renders it. They are still rendered on the server.

export const LandingNav = dynamic(() => import("./landing-nav").then((m) => m.LandingNav));
export const HeroSection = dynamic(() => import("./hero-section").then((m) => m.HeroSection));
export const SoloDoctorSection = dynamic(() =>
  import("./solo-doctor-section").then((m) => m.SoloDoctorSection)
);
export const ServicesSection = dynamic(() =>
  import("./services-section").then((m) => m.ServicesSection)
);
export const DoctorsClient = dynamic(() => import("./doctors-client").then((m) => m.DoctorsClient));
export const FAQSection = dynamic(() => import("./faq-section").then((m) => m.FAQSection));
export const BookingStudioProvider = dynamic(() =>
  import("./booking-studio").then((m) => m.BookingStudioProvider)
);
export const BookingStudioSection = dynamic(() =>
  import("./booking-studio").then((m) => m.BookingStudioSection)
);
export const ChatBubble = dynamic(() => import("@/components/chat/chat-bubble"));

// The patient's own appointments and history.
export const UpcomingAppointments = dynamic(() =>
  import("./upcoming-appointments").then((m) => m.UpcomingAppointments)
);
export const PatientHistoryPanels = dynamic(() =>
  import("./patient-history-panels").then((m) => m.PatientHistoryPanels)
);
export const RecordsPanel = dynamic(() => import("./records-panel").then((m) => m.RecordsPanel));
export const PastVisitsList = dynamic(() =>
  import("./past-visits-list").then((m) => m.PastVisitsList)
);
