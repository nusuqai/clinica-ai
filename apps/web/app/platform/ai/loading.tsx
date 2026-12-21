import { PageHeaderSkeleton, Skeleton } from "@/components/ui/skeleton";
import { AiAnalyticsSkeleton } from "@/app/platform/_components/ai/skeleton";

export default function Loading() {
  return (
    <div>
      <PageHeaderSkeleton />
      <Skeleton className="mb-6 h-10 w-96 rounded-xl" />
      <Skeleton className="mb-6 h-9 w-80 rounded-lg" />
      <AiAnalyticsSkeleton />
    </div>
  );
}
