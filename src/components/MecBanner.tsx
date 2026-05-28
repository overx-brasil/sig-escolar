import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface MecBannerProps {
  compact?: boolean;
}

export default function MecBanner({ compact }: MecBannerProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 px-3 py-1.5 rounded-lg border border-amber-500/30 text-[10px]">
        <AlertTriangle className="h-3.5 w-3.5" />
        <span>Campos MEC são obrigatórios p/ o Censo.</span>
      </div>
    );
  }

  return (
    <Alert className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
      <AlertTriangle className="h-4 w-4 text-amber-600" />
      <AlertDescription className="text-xs text-amber-700 dark:text-amber-400">
        Campos com <span className="font-bold">*</span> e badge{" "}
        <span className="font-bold text-amber-600">MEC</span> são obrigatórios para envio ao MEC/Educacenso/FUNDEB.
        Registros incompletos serão bloqueados nas exportações federais.
      </AlertDescription>
    </Alert>
  );
}
