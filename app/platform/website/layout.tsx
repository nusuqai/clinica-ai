import type { Metadata } from "next";
import "@/components/website/fonts/fonts.css";
import { StudioBar } from "./_components/studio-bar";
import { StudioProvider } from "./_components/studio-provider";

export const metadata: Metadata = { title: "مكتبة المواقع" };

/** The website studio. Access is checked by the platform layout above it. */
export default function WebsiteStudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <StudioProvider>
      <div data-workspace className="flex min-h-full flex-col lg:h-full">
        <StudioBar />
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </StudioProvider>
  );
}
