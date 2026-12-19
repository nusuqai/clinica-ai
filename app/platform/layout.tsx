import { notFound } from "next/navigation";
import { ClinicRequestStatus } from "@prisma/client";
import { requirePlatformAdmin } from "@/lib/auth";
import { getTenantSlug } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { SidebarProvider } from "@/components/ui/sidebar";
import PlatformSidebar from "./_components/platform-sidebar";
import MobileBar from "./_components/mobile-bar";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  // The console belongs to the root domain. On a clinic's subdomain it simply
  // doesn't exist — platform admins reach it from the platform host.
  if (await getTenantSlug()) notFound();

  const user = await requirePlatformAdmin();
  const pendingRequests = await prisma.clinicRequest.count({
    where: { status: ClinicRequestStatus.PENDING },
  });

  return (
    <div dir="rtl">
      {/* Expanded/collapsed rail on desktop (Ctrl/⌘+B toggles it), a sheet on phones. */}
      <SidebarProvider className="h-screen overflow-hidden bg-background">
        <PlatformSidebar email={user.email ?? ""} pendingRequests={pendingRequests} />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <MobileBar />
          <main className="flex-1 overflow-y-auto">
            {/* Workspace pages (the website studio) mark themselves data-workspace
                to use the whole area instead of the reading column. */}
            <div className="mx-auto w-full max-w-7xl px-4 py-6 has-[[data-workspace]]:h-full has-[[data-workspace]]:max-w-none has-[[data-workspace]]:p-0 md:px-8 md:py-8 md:has-[[data-workspace]]:p-0">
              {children}
            </div>
          </main>
        </div>
      </SidebarProvider>
    </div>
  );
}
