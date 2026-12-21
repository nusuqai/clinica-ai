"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import type { Paginated } from "@clinica/core/lib/pagination";
import { clinicsPageAction } from "@/server/actions/clinics";
import { useLoadMore } from "@/hooks/use-load-more";
import { clinicHost, clinicOrigin } from "@clinica/core/lib/clinic-url";
import { cn } from "@/lib/utils";
import { InfiniteScroll } from "@/components/ui/infinite-scroll";
import { ClinicLogo } from "@/components/general/clinic-logo";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { KIND_LABELS } from "@/app/platform/_components/clinic/kind-picker";
import { UnitsMeter } from "@/app/platform/_components/units-meter";

type ClinicRow = Awaited<ReturnType<typeof clinicsPageAction>>["items"][number];

/**
 * Every clinic, one row each — just enough to recognise it and spot trouble
 * (switched off, out of units). The row opens the clinic's page, where
 * everything else about it lives.
 */
export default function ClinicsTable({
  initial,
  filters,
}: {
  initial: Paginated<ClinicRow>;
  filters: { query?: string; active?: string };
}) {
  const router = useRouter();
  const { items, hasMore, loading, error, loadMore } = useLoadMore(initial, (page) =>
    clinicsPageAction(filters, page)
  );

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <Table className="w-full font-sans text-sm">
          <TableHeader>
            <TableRow className="border-b border-border bg-muted/40 text-muted-foreground hover:bg-muted/40">
              <TableHead className="px-4 py-3 text-start font-medium">العيادة</TableHead>
              <TableHead className="px-4 py-3 text-start font-medium">النوع</TableHead>
              <TableHead className="px-4 py-3 text-start font-medium">وحدات المساعد</TableHead>
              <TableHead className="px-4 py-3 text-start font-medium">الفريق</TableHead>
              <TableHead className="px-4 py-3 text-start font-medium">الحالة</TableHead>
              <TableHead className="w-10 px-4 py-3" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-14 text-center text-muted-foreground">
                  لا توجد عيادات مطابقة
                </TableCell>
              </TableRow>
            )}
            {items.map((c) => {
              const href = `/platform/clinics/${c.id}`;
              return (
                <TableRow
                  key={c.id}
                  onClick={() => router.push(href)}
                  className={cn(
                    "group cursor-pointer border-b border-border/60 last:border-0 hover:bg-muted/40",
                    !c.isActive && "text-muted-foreground"
                  )}
                >
                  <TableCell className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ClinicLogo
                        src={c.logoUrl}
                        name={c.name}
                        className={cn("h-10 w-10", !c.isActive && "opacity-50 grayscale")}
                      />
                      <div className="min-w-0">
                        {/* The real link — keyboard and middle-click reach the clinic through it. */}
                        <Link
                          href={href}
                          onClick={(e) => e.stopPropagation()}
                          className="block truncate font-semibold text-foreground focus-visible:underline"
                        >
                          {c.name}
                        </Link>
                        <a
                          href={clinicOrigin(c.slug)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary hover:underline"
                          dir="ltr"
                        >
                          {clinicHost(c.slug)}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-muted-foreground">
                    {KIND_LABELS[c.kind]}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <UnitsMeter
                      balance={c.aiCredit?.unitBalance ?? 0}
                      threshold={c.aiCredit?.lowUnitsThreshold ?? 50}
                      aiEnabled={c.aiCredit?.aiEnabled ?? true}
                    />
                  </TableCell>
                  <TableCell className="px-4 py-3 tabular-nums text-muted-foreground">
                    {c._count.doctors.toLocaleString("en-US")} طبيب ·{" "}
                    {c._count.members.toLocaleString("en-US")} عضو
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                      <span
                        className={cn(
                          "h-2 w-2 rounded-full",
                          c.isActive ? "bg-emerald-500" : "bg-muted-foreground/40"
                        )}
                      />
                      <span className={c.isActive ? "text-foreground" : "text-muted-foreground"}>
                        {c.isActive ? "نشطة" : "موقوفة"}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-3 text-muted-foreground/50 group-hover:text-foreground">
                    <ChevronLeft className="h-4 w-4" />
                  </TableCell>
                </TableRow>
              );
            })}
            <InfiniteScroll
              as="tr"
              onLoadMore={loadMore}
              hasMore={hasMore}
              loading={loading}
              error={error}
            />
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
