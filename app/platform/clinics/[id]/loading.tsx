import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div>
      <Skeleton className="mb-4 h-4 w-24" />
      <div className="mb-6 flex items-center gap-4">
        <Skeleton className="h-14 w-14 rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
      </div>
      <Skeleton className="mb-6 h-10 w-full max-w-3xl rounded-xl" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}
