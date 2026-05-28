import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, RefreshCw } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import type { LucideIcon } from "lucide-react";

interface QueryStateHandlerProps {
  isLoading: boolean;
  isError: boolean;
  error?: Error | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  emptyTitle?: string;
  emptyIcon?: LucideIcon;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  skeletonCount?: number;
  onRetry?: () => void;
  children: ReactNode;
}

function LoadingSkeleton({ count = 3 }: { count: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 stagger-children">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-6 space-y-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-3 w-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ErrorState({ error, onRetry }: { error?: Error | null; onRetry?: () => void }) {
  return (
    <Card className="border-destructive/30 animate-in fade-in-0 duration-300">
      <CardContent className="flex flex-col items-center justify-center py-12 gap-4">
        <div className="rounded-full bg-destructive/10 p-4">
          <AlertCircle className="h-10 w-10 text-destructive" />
        </div>
        <div className="text-center space-y-1.5">
          <p className="font-semibold text-foreground">Ops! Tivemos um probleminha</p>
          <p className="text-sm text-muted-foreground max-w-sm">
            {error?.message || "Às vezes a internet ou o sistema dão uma canseira. Vamos tentar de novo?"}
          </p>
        </div>
        {onRetry && (
          <Button variant="outline" onClick={onRetry} className="gap-2 mt-2">
            <RefreshCw className="h-4 w-4" />
            Tentar de Novo
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function QueryStateHandler({
  isLoading,
  isError,
  error,
  isEmpty = false,
  emptyMessage = "Parece que esta lista está vazia. Que tal adicionar algo novo?",
  emptyTitle = "Ainda não temos nada por aqui",
  emptyIcon,
  emptyActionLabel,
  onEmptyAction,
  skeletonCount = 3,
  onRetry,
  children,
}: QueryStateHandlerProps) {
  if (isLoading) return <LoadingSkeleton count={skeletonCount} />;
  if (isError) return <ErrorState error={error} onRetry={onRetry} />;
  if (isEmpty)
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyMessage}
        icon={emptyIcon}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  return <>{children}</>;
}
