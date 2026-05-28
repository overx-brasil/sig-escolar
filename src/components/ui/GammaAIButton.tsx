import { Button } from "@/components/ui/button";
import { Presentation, ArrowUpRight, Info } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface GammaAIButtonProps {
  prompt?: string;
  buttonText?: string;
  className?: string;
  variant?: "primary" | "outline" | "glass";
}

/**
 * GammaAIButton — SigEscolar v2.0
 * Integração com Gamma.app para geração de apresentações via IA.
 *
 * STATUS: Desabilitado — integração real com API do Gamma.app pendente.
 * Para habilitar: configurar API key em .env e implementar chamada real
 * em gammaApiService.generatePresentation().
 * @see https://gamma.app/docs/api
 */
export function GammaAIButton({
  buttonText = "Gerar Apresentação AI",
  className,
  variant = "primary"
}: GammaAIButtonProps) {
  const { profile } = useAuth();

  // Exclusivo para desenvolvedor
  if (profile?.role !== "desenvolvedor") return null;

  const handleDisabled = () => {
    toast.info("Gamma AI", {
      description: "Integração em configuração. API key necessária.",
    });
  };

  const variantStyles = {
    primary: "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xl opacity-50 cursor-not-allowed",
    outline: "border-2 border-purple-500/30 text-purple-600 opacity-50 cursor-not-allowed",
    glass: "bg-white/10 backdrop-blur-md border border-white/20 text-white opacity-50 cursor-not-allowed"
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            onClick={handleDisabled}
            disabled
            className={cn(
              "h-12 px-6 rounded-2xl font-bold text-[10px] uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all",
              variantStyles[variant],
              className
            )}
          >
            <Presentation className="h-4 w-4" />
            {buttonText}
            <ArrowUpRight className="h-3 w-3 opacity-30" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <div className="flex items-center gap-2">
            <Info className="h-3 w-3" />
            <p className="text-xs">Gamma AI: integração pendente — configure a API key</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
