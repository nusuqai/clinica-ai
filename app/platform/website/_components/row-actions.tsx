"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Delete, shared by every list in the studio. Order is changed by dragging (sortable.tsx). */
export function RowActions<T>({
  list,
  index: i,
  name,
  onChange,
}: {
  list: T[];
  index: number;
  name: string;
  onChange: (list: T[]) => void;
}) {
  return (
    <Button
      variant="ghost-destructive"
      size="icon-sm"
      aria-label={`حذف ${name}`}
      onClick={() => onChange(list.filter((_, n) => n !== i))}
    >
      <Trash2 />
    </Button>
  );
}
