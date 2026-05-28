import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardSkeletonProps {
  cards?: number;
  columns?: number;
}

export function DashboardSkeleton({ cards = 4, columns = 4 }: DashboardSkeletonProps) {
  const colClass =
    columns === 2 ? "md:grid-cols-2" :
    columns === 3 ? "md:grid-cols-2 lg:grid-cols-3" :
    "md:grid-cols-2 lg:grid-cols-4";

  return (
    <div className={`grid gap-4 ${colClass} animate-in fade-in-0 duration-300`}>
      {Array.from({ length: cards }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <CardHeader className="pb-2">
            <Skeleton className="h-4 w-2/3" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-3 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
