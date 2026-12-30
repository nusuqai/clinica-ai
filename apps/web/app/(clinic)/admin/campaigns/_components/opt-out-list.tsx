"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { MarketingOptOutSource } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { formatAddress } from "@clinica/core/lib/campaigns/shared";
import {
  addOptOutsAction,
  listOptOutsAction,
  removeOptOutAction,
  type OptOutRow,
} from "@/server/actions/campaigns";

const SOURCE_LABEL: Record<MarketingOptOutSource, string> = {
  KEYWORD: "ردّ بكلمة الإيقاف",
  AI: "طلبه من المساعد الذكي",
  META: "من واتساب (Meta)",
  STAFF: "أضافه الفريق",
};

const fmt = (iso: string) =>
  new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(iso)
  );

export default function OptOutList({ initial }: { initial: OptOutRow[] }) {
  const confirm = useConfirm();
  const [rows, setRows] = useState(initial);
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [adding, startAdd] = useTransition();

  useEffect(() => {
    if (!query) {
      setRows(initial);
      return;
    }
    const t = setTimeout(async () => {
      const found = await listOptOutsAction(query);
      if (found) setRows(found);
    }, 250);
    return () => clearTimeout(t);
  }, [query, initial]);

  const add = () =>
    startAdd(async () => {
      const r = await addOptOutsAction(text);
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      const { added, invalid } = r.data;
      toast.success(`أُضيف ${added} رقم`);
      if (invalid.length) toast.warning(`${invalid.length} رقم غير صالح لم يُضف`);
      setText("");
      const updated = await listOptOutsAction(query);
      if (updated) setRows(updated);
    });

  const remove = (address: string, label: string) =>
    confirm({
      title: "إزالة من قائمة الإيقاف",
      description: (
        <>
          إزالة <span dir="ltr">{label}</span> من القائمة؟
        </>
      ),
      warning: "سيعود الرقم لاستلام الحملات. تأكد أنه طلب ذلك.",
      onConfirm: async () => {
        const r = await removeOptOutAction(address);
        if (!r.ok) return { error: r.error };
        setRows((rs) => rs.filter((x) => x.address !== address));
      },
    });

  return (
    <div className="grid gap-5 font-sans lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div>
        <div className="relative mb-3 w-full sm:w-72">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث بالرقم..."
            className="ps-9"
            dir="ltr"
          />
        </div>
        <Card className="overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                <th className="px-4 py-3 text-start font-medium">الرقم</th>
                <th className="px-4 py-3 text-start font-medium">المصدر</th>
                <th className="px-4 py-3 text-start font-medium">التاريخ</th>
                <th className="w-12 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-muted-foreground">
                    {query ? "لا توجد نتائج" : "لا أحد في قائمة الإيقاف"}
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-muted/30">
                  <td className="px-4 py-2.5">
                    {r.name && <p className="text-foreground">{r.name}</p>}
                    <p
                      className={r.name ? "text-xs text-muted-foreground" : "text-foreground"}
                      dir="ltr"
                    >
                      <span className="block text-start">{formatAddress(r.address)}</span>
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">
                    {SOURCE_LABEL[r.source]}
                    {r.campaign && (
                      <>
                        {" · "}
                        <Link
                          href={`/admin/campaigns/${r.campaign.id}`}
                          className="underline underline-offset-2 hover:text-foreground"
                        >
                          {r.campaign.name}
                        </Link>
                      </>
                    )}
                    {r.createdBy && ` · ${r.createdBy.fullName}`}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{fmt(r.createdAt)}</td>
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => remove(r.address, r.name ?? formatAddress(r.address))}
                      className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive"
                      aria-label="إزالة"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
      <Card className="space-y-3 self-start p-5">
        <p className="text-sm font-medium text-foreground">إضافة أرقام</p>
        <Textarea
          rows={5}
          dir="ltr"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"201001234567\n966501234567"}
          className="font-mono text-xs"
        />
        <Button className="w-full" onClick={add} disabled={adding || !text.trim()}>
          {adding ? "جارٍ الإضافة..." : "إضافة للقائمة"}
        </Button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          تُضاف تلقائياً عندما يرد المريض بـ «إيقاف» أو «stop»، أو يوقف الرسائل التسويقية من واتساب.
        </p>
      </Card>
    </div>
  );
}
