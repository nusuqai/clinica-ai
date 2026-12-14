"use client";

import dynamic from "next/dynamic";

// The interactive parts of the platform's own landing page, each in its own
// chunk, so they are not sent with clinic websites, which are served from the
// same address on their own hosts (see components/landing/lazy.tsx).

export const MarketingNav = dynamic(() => import("./marketing-nav").then((m) => m.MarketingNav));
export const SaasFaq = dynamic(() => import("./saas-faq").then((m) => m.SaasFaq));
export const RequestClinicForm = dynamic(() =>
  import("./request-clinic-form").then((m) => m.RequestClinicForm)
);
