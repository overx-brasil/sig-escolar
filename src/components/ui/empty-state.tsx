import { type LucideIcon, Inbox } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon?: LucideIcon;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon = Inbox,
  title = "Nenhum registro encontrado",
  description = "Não há dados para exibir no momento.",
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <Card className={className}>
      <CardContent className="flex flex-col items-center justify-center py-16 gap-4 animate-in fade-in-0 duration-500">
        <div className="rounded-full bg-muted p-4">
          <Icon className="h-10 w-10 text-muted-foreground/60" />
        </div>
        <div className="text-center space-y-1.5 max-w-sm">
          <p className="font-semibold text-foreground text-base">{title}</p>
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        </div>
        {actionLabel && onAction && (
          <Button onClick={onAction} className="mt-2 gap-2">
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
