import type { Metadata } from "next";
import { LivePage } from "@/components/website/live-page";
import { findPage } from "@/server/services/liveSite";
import { pageMetadata } from "@/server/services/liveSiteSeo";

async function sitePage(path: string) {
  const found = await findPage(path);
  return found && "page" in found ? found.page : null;
}

/**
 * The clinic's own design of a sign-in screen, when it has a website.
 * null = the standard screen.
 */
export async function siteScreen(path: string, extra?: { resendIn?: number }) {
  const live = await sitePage(path);
  return live && <LivePage live={live} {...extra} />;
}

export const siteScreenMetadata = (path: string) => async (): Promise<Metadata> => {
  const live = await sitePage(path);
  return live ? pageMetadata(live) : {};
};
