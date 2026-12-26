import { notFound } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/auth";
import type { platformShell } from "@clinica/core/server/screens/platform";
import { load } from "@/lib/api";
import { getTenantSlug } from "@/lib/tenant";
import { SidebarProvider } from "@/components/ui/sidebar";
import PlatformSidebar from "./_components/platform-sidebar";
import MobileBar from "./_components/mobile-bar";

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  // The console belongs to the root domain. On a clinic's subdomain it simply
  // doesn't exist — platform admins reach it from the platform host.
  if (await getTenantSlug()) notFound();

  const user = await requirePlatformAdmin();
  const { pendingRequests } = await load<typeof platformShell>("platform/shell");

  return (
    <div dir="rtl">
      {/* Expanded/collapsed rail on desktop (Ctrl/⌘+B toggles it), a sheet on phones. */}
      <SidebarProvider className="h-screen overflow-hidden bg-background">
        <PlatformSidebar email={user.email ?? ""} pendingRequests={pendingRequests} />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <MobileBar />
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8">{children}</div>
          </main>
        </div>
      </SidebarProvider>
    </div>
  );
}
