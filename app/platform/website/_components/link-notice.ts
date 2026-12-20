import { toast } from "sonner";
import { SECTION_ANCHORS } from "@/lib/website/links";
import type { SitePage } from "@/lib/website/types";

/** Says where a link in the preview goes, when the preview cannot follow it. */
export function announceLink(href: string, pages: SitePage[]) {
  if (href.startsWith("#")) {
    const name = SECTION_ANCHORS.find((a) => a.value === href)?.label ?? href;
    toast.info(`هذا الرابط ينتقل إلى قسم «${name}».`);
  } else if (href.startsWith("/")) {
    const page = pages.find((p) => p.path === href.split("#")[0]);
    if (page) toast.info(`هذا الرابط يفتح صفحة «${page.title.ar}».`);
    else toast.error("هذا الرابط يشير إلى صفحة غير موجودة.");
  } else if (href.startsWith("tel:")) {
    toast.info("هذا الزر يتصل بالعيادة.");
  } else if (href.startsWith("mailto:")) {
    toast.info("هذا الزر يكتب بريدًا للعيادة.");
  } else if (href.startsWith("https://wa.me/")) {
    const message = new URL(href).searchParams.get("text");
    toast.info("هذا الزر يفتح واتساب العيادة", { description: message ?? undefined });
  } else {
    toast.info("هذا الرابط يفتح خارج الموقع", { description: href });
  }
}
