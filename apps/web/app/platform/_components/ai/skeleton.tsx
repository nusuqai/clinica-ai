import { Skeleton } from "@/components/ui/skeleton";

export function AiAnalyticsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-[116px] rounded-2xl" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Skeleton className="h-72 rounded-2xl xl:col-span-2" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}
