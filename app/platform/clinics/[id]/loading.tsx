import { Skeleton } from "@/components/ui/skeleton";

// The [id] layout already draws the header and tab bar; this covers only the panel.
export default function Loading() {
  return <Skeleton className="h-96 rounded-2xl" />;
}
