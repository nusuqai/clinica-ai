"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SECTION_ANCHORS, linkKind, whatsappLink, type LinkKind } from "@/lib/website/links";
import { useEditorScope } from "./editor-scope";

const KINDS: { value: LinkKind; label: string; start: string }[] = [
  { value: "section", label: "قسم في نفس الصفحة", start: "#book" },
  { value: "page", label: "صفحة في الموقع", start: "/" },
  { value: "external", label: "رابط خارجي", start: "https://" },
  { value: "whatsapp", label: "رسالة واتساب", start: whatsappLink("مرحبًا، أريد الاستفسار.") },
  { value: "call", label: "مكالمة هاتفية", start: "call:" },
];
const WHOLE_PAGE = "top";

/** Where a button or link goes. The choice decides what is asked next. */
export function LinkControl({
  id,
  label,
  value,
  kinds = ["section", "page", "external", "whatsapp", "call"],
  onChange,
}: {
  id?: string;
  label: string;
  value: string;
  kinds?: LinkKind[];
  onChange: (href: string) => void;
}) {
  const { pages } = useEditorScope();
  const kind = linkKind(value);
  const [path, anchor] = value.split("#");
  const anchorKnown = SECTION_ANCHORS.some((a) => a.value === value);

  return (
    <div className="space-y-1.5">
      <Select
        dir="rtl"
        value={kind}
        onValueChange={(next) => onChange(KINDS.find((k) => k.value === next)!.start)}
      >
        <SelectTrigger id={id} aria-label={`${label}: نوع الوجهة`} className="h-9">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {KINDS.filter((k) => kinds.includes(k.value)).map((k) => (
            <SelectItem key={k.value} value={k.value}>
              {k.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {kind === "section" && (
        <Select dir="rtl" value={value || "#"} onValueChange={onChange}>
          <SelectTrigger aria-label={`${label}: القسم`} className="h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {!anchorKnown && value && <SelectItem value={value}>{value}</SelectItem>}
            {SECTION_ANCHORS.map((a) => (
              <SelectItem key={a.value} value={a.value}>
                {a.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {kind === "page" && (
        <div className="grid grid-cols-2 gap-1.5">
          <Select
            dir="rtl"
            value={path}
            onValueChange={(next) => onChange(anchor ? `${next}#${anchor}` : next)}
          >
            <SelectTrigger aria-label={`${label}: الصفحة`} className="h-9">
              <SelectValue placeholder="صفحة محذوفة" />
            </SelectTrigger>
            <SelectContent>
              {pages.map((p) => (
                <SelectItem key={p.id} value={p.path}>
                  {p.title.ar}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            dir="rtl"
            value={anchor ? `#${anchor}` : WHOLE_PAGE}
            onValueChange={(next) => onChange(next === WHOLE_PAGE ? path : path + next)}
          >
            <SelectTrigger aria-label={`${label}: قسم الصفحة`} className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={WHOLE_PAGE}>أول الصفحة</SelectItem>
              {SECTION_ANCHORS.filter((a) => a.value !== "#").map((a) => (
                <SelectItem key={a.value} value={a.value}>
                  {a.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {kind === "external" && (
        <Input
          aria-label={`${label}: العنوان`}
          dir="ltr"
          placeholder="https://"
          value={value}
          // Cleared, it would turn into "a section" and the box would vanish.
          onChange={(e) => onChange(e.target.value || "https://")}
          className="h-9"
        />
      )}

      {kind === "whatsapp" && (
        <Textarea
          aria-label={`${label}: نص الرسالة`}
          placeholder="الرسالة التي تُكتب للمريض جاهزة"
          value={value.slice("whatsapp:".length)}
          onChange={(e) => onChange(whatsappLink(e.target.value))}
          className="min-h-16"
        />
      )}
    </div>
  );
}
