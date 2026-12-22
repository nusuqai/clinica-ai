import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Skeleton } from "@/components/ui/skeleton";
import { RememberClinic } from "@/app/platform/_components/recent-clinics";
import ClinicHeader from "./_components/clinic-header";
import ClinicTabs from "./_components/clinic-tabs";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The clinic's header and tab bar. Layouts don't re-render when only the
 * search params change, so a ?tab= switch skips the auth check and clinic
 * query here and refetches just the page (the active panel). router.refresh()
 * after a mutation still re-renders this layout, so the header stays current.
 */
export default async function PlatformClinicLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  return (
    <div>
      <Suspense fallback={<HeaderSkeleton />}>
        <Header clinicId={id} />
      </Suspense>
      <ClinicTabs clinicId={id}>{children}</ClinicTabs>
    </div>
  );
}

async function Header({ clinicId }: { clinicId: string }) {
  await requirePlatformAdmin();
  const clinic = await prisma.clinic.findUnique({
    where: { id: clinicId },
    select: {
      id: true,
      name: true,
      slug: true,
      website: { select: { logoUrl: true } },
      isActive: true,
      kind: true,
      aiCredit: { select: { unitBalance: true, lowUnitsThreshold: true, aiEnabled: true } },
    },
  });
  if (!clinic) notFound();
  const logoUrl = clinic.website?.logoUrl ?? null;

  return (
    <>
      <RememberClinic clinic={{ id: clinic.id, name: clinic.name, logoUrl }} />
      <ClinicHeader
        clinic={{
          id: clinic.id,
          name: clinic.name,
          slug: clinic.slug,
          logoUrl,
          isActive: clinic.isActive,
          kind: clinic.kind,
          unitBalance: clinic.aiCredit?.unitBalance ?? 0,
          lowUnitsThreshold: clinic.aiCredit?.lowUnitsThreshold ?? 50,
          aiEnabled: clinic.aiCredit?.aiEnabled ?? true,
        }}
      />
    </>
  );
}

function HeaderSkeleton() {
  return (
    <>
      <Skeleton className="mb-4 h-4 w-24" />
      <div className="mb-6 flex items-center gap-4">
        <Skeleton className="h-14 w-14 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
      </div>
    </>
  );
}
