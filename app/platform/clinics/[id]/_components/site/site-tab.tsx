import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { listBranches } from "@/server/services/branches";
import { listPackages } from "@/server/services/packages";
import { getSiteState } from "@/server/services/site";
import {
  listDoctorPictures,
  listFaqs,
  listServicePictures,
  listTestimonials,
} from "@/server/services/site-content";
import { SiteEditor } from "./site-editor";
import { SiteStart } from "./site-start";

/** The "الموقع" tab of a clinic: the website builder, or its first step. */
export async function SiteTab({ clinicId }: { clinicId: string }) {
  const [clinic, state] = await Promise.all([
    prisma.clinic.findUnique({
      where: { id: clinicId },
      select: { id: true, slug: true, name: true, kind: true, legacyLanding: true },
    }),
    getSiteState(clinicId),
  ]);
  if (!clinic) notFound();
  if (!state) return <SiteStart clinic={clinic} legacy={clinic.legacyLanding} />;

  const [faqs, testimonials, doctors, services, packages, branches] = await Promise.all([
    listFaqs(clinicId),
    listTestimonials(clinicId),
    listDoctorPictures(clinicId),
    listServicePictures(clinicId),
    listPackages(clinicId, null),
    listBranches(clinicId, { activeOnly: true }),
  ]);

  return (
    <SiteEditor
      clinic={clinic}
      initial={state}
      initialContent={{ faqs, testimonials, doctors, services }}
      sources={{
        packages: packages.filter((p) => p.isActive).map((p) => ({ id: p.id, name: p.name })),
        branches: branches.map((b) => ({ id: b.id, name: b.name })),
      }}
    />
  );
}
