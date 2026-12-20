"use client";

import { Copy, RotateCcw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SAMPLE_SITES } from "@/lib/website/sites";
import { copyJson } from "./copy-json";
import { SiteEditor } from "./site-editor";
import { useStudio } from "./studio-provider";

/** The sample websites, to try things out. Nothing here is saved. */
export function PagesWorkspace() {
  const router = useRouter();
  const wanted = useSearchParams().get("p");
  const { sites, updateSite } = useStudio();
  const site = sites.find((s) => s.id === wanted) ?? sites[0];

  const copySite = () => {
    const { data: _data, name: _name, description: _description, ...rest } = site;
    return copyJson(rest, "تم نسخ وصف الموقع");
  };

  return (
    <SiteEditor
      key={site.id}
      site={site}
      onChange={(by) => updateSite(site.id, by)}
      head={
        <>
          <Select
            dir="rtl"
            value={site.id}
            onValueChange={(id) =>
              router.replace(`/platform/website/pages?p=${id}`, { scroll: false })
            }
          >
            <SelectTrigger aria-label="الموقع">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sites.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="px-1 font-sans text-xs leading-relaxed text-muted-foreground">
            {site.description}
          </p>
        </>
      }
      foot={(restore) => (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => {
              const before = site;
              restore(SAMPLE_SITES.find((s) => s.id === site.id)!);
              toast("عاد الموقع لحالته الأولى", {
                action: { label: "تراجع", onClick: () => restore(before) },
              });
            }}
          >
            <RotateCcw />
            إرجاع الموقع
          </Button>
          <Button variant="outline" size="sm" className="flex-1" onClick={copySite}>
            <Copy />
            نسخ JSON
          </Button>
        </div>
      )}
    />
  );
}
