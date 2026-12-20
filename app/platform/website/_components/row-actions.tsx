"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Move up, move down, delete: shared by every list in the studio. */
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
  const move = (by: number) => {
    const next = [...list];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={i === 0}
        aria-label={`تقديم ${name}`}
        onClick={() => move(-1)}
      >
        <ArrowUp />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={i === list.length - 1}
        aria-label={`تأخير ${name}`}
        onClick={() => move(1)}
      >
        <ArrowDown />
      </Button>
      <Button
        variant="ghost-destructive"
        size="icon-sm"
        aria-label={`حذف ${name}`}
        onClick={() => onChange(list.filter((_, n) => n !== i))}
      >
        <Trash2 />
      </Button>
    </>
  );
}
