"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CampaignContact } from "@clinica/core/server/services/campaigns/audience";
import type { FormNumber } from "./campaign-form";
import { numberLabel } from "./number-label";

export type VisitFilter =
  "any" | "within30" | "within90" | "within180" | "over90" | "over180" | "never";

const VISIT_LABEL: Record<VisitFilter, string> = {
  any: "أي زيارة",
  within30: "زار خلال 30 يوماً",
  within90: "زار خلال 90 يوماً",
  within180: "زار خلال 6 أشهر",
  over90: "لم يزر منذ 90 يوماً",
  over180: "لم يزر منذ 6 أشهر",
  never: "لم يحجز أبداً",
};

const PAGE = 100;
const DAY = 86400_000;

function matchesVisit(c: CampaignContact, f: VisitFilter, now: number): boolean {
  if (f === "any") return true;
  if (f === "never") return !c.everBooked;
  const last = c.lastVisitAt ? new Date(c.lastVisitAt).getTime() : null;
  const within = (days: number) => last !== null && now - last <= days * DAY;
  switch (f) {
    case "within30":
      return within(30);
    case "within90":
      return within(90);
    case "within180":
      return within(180);
    case "over90":
      return last !== null && !within(90);
    case "over180":
      return last !== null && !within(180);
  }
}

const fmtDate = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short", year: "numeric" }).format(
        new Date(iso)
      )
    : "—";

export default function AudiencePicker({
  contacts,
  branches,
  numbers,
  selected,
  onSelectedChange,
  assignment,
  onOverride,
  onOverrideMany,
}: {
  contacts: CampaignContact[];
  branches: { id: string; name: string }[];
  /** The campaign's chosen numbers. */
  numbers: FormNumber[];
  selected: Set<string>;
  onSelectedChange: (next: Set<string>) => void;
  /** conversationId → the number that will send to them. */
  assignment: Map<string, string>;
  onOverride: (conversationId: string, configId: string) => void;
  /** Bulk: these people send from `configId`; null = back to automatic. */
  onOverrideMany: (conversationIds: string[], configId: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [branch, setBranch] = useState("all");
  const [visit, setVisit] = useState<VisitFilter>("any");
  const [lastChat, setLastChat] = useState("all");
  const [onlySelected, setOnlySelected] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  // Remounts the bulk picker so it shows its placeholder again after each use.
  const [bulkKey, setBulkKey] = useState(0);

  const branchName = useMemo(() => new Map(branches.map((b) => [b.id, b.name])), [branches]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    return contacts.filter((c) => {
      if (onlySelected && !selected.has(c.conversationId)) return false;
      if (q && !(c.name.toLowerCase().includes(q) || (qDigits && !!c.phone?.includes(qDigits))))
        return false;
      if (
        branch === "none" ? c.homeBranchId !== null : branch !== "all" && c.homeBranchId !== branch
      )
        return false;
      if (lastChat !== "all" && c.lastConfigId !== lastChat) return false;
      return matchesVisit(c, visit, now);
    });
  }, [contacts, query, branch, visit, lastChat, onlySelected, selected]);

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((c) => selected.has(c.conversationId));

  const toggleAllFiltered = () => {
    const next = new Set(selected);
    if (allFilteredSelected) for (const c of filtered) next.delete(c.conversationId);
    else for (const c of filtered) next.add(c.conversationId);
    onSelectedChange(next);
  };
  const toggle = (id: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    onSelectedChange(next);
  };

  if (contacts.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border p-6 text-center font-sans text-sm text-muted-foreground">
        لا توجد جهات اتصال واتساب بعد — يمكنك لصق الأرقام في الأسفل.
      </p>
    );
  }

  return (
    <div className="space-y-3 font-sans">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="بحث بالاسم أو الرقم..."
            className="ps-9"
          />
        </div>
        <Select
          value={branch}
          onValueChange={(v) => {
            setBranch(v);
            setLimit(PAGE);
          }}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الفروع</SelectItem>
            {branches.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                فرع {b.name}
              </SelectItem>
            ))}
            <SelectItem value="none">بدون فرع معروف</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={visit}
          onValueChange={(v) => {
            setVisit(v as VisitFilter);
            setLimit(PAGE);
          }}
        >
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(VISIT_LABEL) as VisitFilter[]).map((k) => (
              <SelectItem key={k} value={k}>
                {VISIT_LABEL[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {numbers.length > 1 && (
          <Select
            value={lastChat}
            onValueChange={(v) => {
              setLastChat(v);
              setLimit(PAGE);
            }}
          >
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">آخر محادثة: أي رقم</SelectItem>
              {numbers.map((n) => (
                <SelectItem key={n.id} value={n.id}>
                  آخر محادثة: {numberLabel(n)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={toggleAllFiltered}
            disabled={filtered.length === 0}
          >
            {allFilteredSelected
              ? `إلغاء تحديد النتائج (${filtered.length})`
              : `تحديد كل النتائج (${filtered.length})`}
          </Button>
          {selected.size > 0 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onSelectedChange(new Set())}
            >
              مسح التحديد
            </Button>
          )}
          {numbers.length > 1 && selected.size > 0 && (
            <Select
              key={bulkKey}
              onValueChange={(v) => {
                onOverrideMany([...selected], v === "auto" ? null : v);
                setBulkKey((k) => k + 1);
              }}
            >
              <SelectTrigger className="h-8 w-auto gap-2 bg-background text-xs">
                <SelectValue placeholder={`إرسال المحدد (${selected.size}) من…`} />
              </SelectTrigger>
              <SelectContent>
                {numbers.map((n) => (
                  <SelectItem key={n.id} value={n.id}>
                    {numberLabel(n)}
                  </SelectItem>
                ))}
                <SelectItem value="auto">توزيع تلقائي</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-muted-foreground">
          <Checkbox checked={onlySelected} onCheckedChange={(v) => setOnlySelected(v === true)} />
          المحدد فقط
          <span className="font-medium tabular-nums text-foreground">{selected.size}</span>
        </label>
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <div className="max-h-[28rem] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur">
              <tr className="text-xs text-muted-foreground">
                <th className="w-10 px-3 py-2" />
                <th className="px-3 py-2 text-start font-medium">جهة الاتصال</th>
                <th className="px-3 py-2 text-start font-medium">فرعه</th>
                <th className="px-3 py-2 text-start font-medium">آخر زيارة</th>
                {numbers.length > 1 && (
                  <th className="px-3 py-2 text-start font-medium">يُرسل من</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-muted-foreground">
                    لا توجد نتائج بهذه الفلاتر
                  </td>
                </tr>
              )}
              {filtered.slice(0, limit).map((c) => {
                const on = selected.has(c.conversationId);
                const assigned = assignment.get(c.conversationId);
                return (
                  <tr
                    key={c.conversationId}
                    className={on ? "bg-primary/[0.03]" : "hover:bg-muted/30"}
                  >
                    <td className="px-3 py-2">
                      <Checkbox
                        checked={on}
                        onCheckedChange={(v) => toggle(c.conversationId, v === true)}
                        aria-label={`تحديد ${c.name}`}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <p className="text-foreground">{c.name}</p>
                      {c.phone ? (
                        <p className="text-xs text-muted-foreground" dir="ltr">
                          +{c.phone}
                        </p>
                      ) : (
                        <p
                          className="text-xs text-muted-foreground"
                          title="واتساب أخفى رقم هذا الشخص، والرسالة تصله على نفس المحادثة"
                        >
                          رقم مخفي
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">
                      {c.homeBranchId ? (branchName.get(c.homeBranchId) ?? "—") : "—"}
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">
                      {c.everBooked ? fmtDate(c.lastVisitAt) : "لم يحجز"}
                    </td>
                    {numbers.length > 1 && (
                      <td className="px-3 py-2">
                        {on && assigned ? (
                          <Select
                            value={assigned}
                            onValueChange={(v) => onOverride(c.conversationId, v)}
                          >
                            <SelectTrigger className="h-8 w-44 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {numbers.map((n) => (
                                <SelectItem key={n.id} value={n.id}>
                                  {numberLabel(n)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length > limit && (
          <div className="border-t border-border p-2 text-center">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setLimit((l) => l + PAGE * 3)}
            >
              عرض المزيد ({filtered.length - limit} متبقٍ)
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
