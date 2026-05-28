import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, Scale } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatCurrency, type GapItem } from "@/lib/investmentCalculations";

interface Props {
  gap: GapItem | null;
  open: boolean;
  onClose: () => void;
}

export function GapResolveModal({ gap, open, onClose }: Props) {
  const navigate = useNavigate();

  if (!gap) return null;

  const steps = gap.howToResolve.split("\n").filter(Boolean);

  return (
    <AlertDialog open={open} onOpenChange={onClose}>
      <AlertDialogContent className="max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-red-700 dark:text-red-400">
            ⚠️ {gap.title}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="destructive">
                  {gap.count} alunos afetados
                </Badge>
                <Badge variant="destructive">
                  Perda: {formatCurrency(gap.totalLoss)}/ano
                </Badge>
              </div>

              <p className="text-sm text-foreground">{gap.description}</p>

              <div className="bg-muted rounded-lg p-4">
                <p className="font-semibold text-sm mb-2">Como resolver:</p>
                <ol className="space-y-2">
                  {steps.map((step, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex gap-2">
                      <span className="font-bold text-foreground shrink-0">{i + 1}.</span>
                      <span>{step.replace(/^\d+\.\s*/, "")}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <Scale className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-blue-800 dark:text-blue-400">Base Legal</p>
                  <p className="text-xs text-blue-700 dark:text-blue-400">{gap.legalRef}</p>
                </div>
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Fechar</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              onClose();
              navigate(gap.actionUrl);
            }}
            className="bg-primary"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            {gap.actionLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
