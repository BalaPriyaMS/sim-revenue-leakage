import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const PerformanceIndicatorSkeleton = () => {
  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} size="sm" className="shadow-sm">
          <CardHeader>
            <Skeleton className="h-4 w-28" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-8 w-24" />
            <Skeleton className="mt-2 h-4 w-36" />
          </CardContent>
        </Card>
      ))}
    </section>
  );
};

export const LeakageMetricsSkeleton = () => (
  <Card className="rounded-sm p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <Skeleton className="h-4 w-72" />
        <Skeleton className="mt-2 h-3.5 w-56" />
      </div>
      <div className="flex gap-1.5">
        <Skeleton className="h-7 w-14 rounded-sm" />
        <Skeleton className="h-7 w-[88px] rounded-sm" />
        <Skeleton className="h-7 w-[84px] rounded-sm" />
        <Skeleton className="h-7 w-[108px] rounded-sm" />
      </div>
    </div>
    <div className="mt-4 flex h-[420px] flex-col overflow-hidden rounded-lg border border-line">
      <Skeleton className="h-14 w-full rounded-none bg-[#f4f7f9]" />
      <div className="flex flex-1 flex-col gap-0">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 border-b border-[#eef2f5] px-2.5 py-[9px]"
          >
            <Skeleton className="size-[15px] shrink-0 rounded-[3px]" />
            <Skeleton className="h-3 w-12" />
            <Skeleton className="ml-auto h-3 w-16" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-1.5 w-[98px]" />
          </div>
        ))}
      </div>
      <div className="h-10 bg-ink" />
    </div>
  </Card>
);
