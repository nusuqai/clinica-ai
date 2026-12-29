"use client";

import { useQueryParam } from "@/hooks/use-query-param";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// A compact `?branch=` picker for page headers that have no FilterBar (the
// dashboard, reports). The server page reads the param and narrows its numbers.
const ALL = "all";

export default function BranchSelect({
  branches,
  allLabel = "كل الفروع",
}: {
  branches: { id: string; name: string }[];
  allLabel?: string;
}) {
  const [value, setValue] = useQueryParam("branch");
  // An id that is not offered here (another clinic's, or outside the member's
  // scope) is ignored by the page too, so show it as "all".
  const current = branches.some((b) => b.id === value) ? value : ALL;

  return (
    <Select value={current} onValueChange={(v) => setValue(v === ALL ? "" : v)}>
      <SelectTrigger className="w-44" aria-label="الفرع">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{allLabel}</SelectItem>
        {branches.map((b) => (
          <SelectItem key={b.id} value={b.id}>
            {b.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
