import { getHostSite } from "@/server/services/liveSite";
import { AuthShell } from "./_components/auth-shell";

// A clinic with its own website draws these screens in its own design; every
// other host shares the standard shell.
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  return (await getHostSite()) ? <>{children}</> : <AuthShell>{children}</AuthShell>;
}
