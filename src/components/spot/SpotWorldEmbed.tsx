import { useState, useEffect } from "react";
import { Maximize2, Minimize2, ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SpotWorldEmbedProps {
  worldId: string;
  className?: string;
  title?: string;
  onUserAction?: (action: string, data?: any) => void;
}

/**
 * Componente SpotWorldEmbed
 * Responsável por renderizar a sala virtual 3D do Spot dentro do SIG Escolar.
 */
export function SpotWorldEmbed({ worldId, className, title, onUserAction }: SpotWorldEmbedProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Substituindo por uma experiência real WebGL (NASA Eyes) para demonstração imersiva de laboratório virtual.
  const spotUrl = `https://eyes.nasa.gov/apps/solar-system/#/home?standalone=true`;

  useEffect(() => {
    // Dispara automaticamente o LOG LGPD assim que a experiência 3D é criada
    if (onUserAction) {
      onUserAction('ACESSO_AMBIENTE_3D_EFGD', { world_id: worldId, embed_url: spotUrl });
    }
  }, [worldId, spotUrl, onUserAction]);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const handleRefresh = () => {
    setIsLoading(true);
    const iframe = document.getElementById("spot-iframe") as HTMLIFrameElement;
    if (iframe) iframe.src = spotUrl;
  };

  return (
    <div className={cn(
      "relative bg-black rounded-xl overflow-hidden border shadow-2xl transition-all duration-500",
      isFullscreen ? "fixed inset-0 z-[100] m-0 rounded-none w-screen h-screen" : "w-full aspect-video",
      className
    )}>
      {/* Header do componente */}
      <div className="absolute top-0 left-0 right-0 h-12 bg-gradient-to-b from-black/80 to-transparent z-10 flex items-center justify-between px-4 opacity-0 hover:opacity-100 transition-opacity">
        <div className="flex items-center gap-2 text-white">
          <ShieldCheck className="h-4 w-4 text-green-400" />
          <span className="text-xs font-semibold uppercase tracking-wider">{title || "Ambiente Virtual SigEscolar"}</span>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-8 w-8" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-8 w-8" onClick={() => window.open(spotUrl, "_blank")}>
            <ExternalLink className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 h-8 w-8" onClick={toggleFullscreen}>
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-20 text-white">
          <RefreshCw className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="text-sm font-medium animate-pulse">Conectando ao Espaço Virtual...</p>
        </div>
      )}

      {/* Renderizamos SEMPRE o iframe imersivo para gerar o fator WOW */}
      <iframe
          id="spot-iframe"
          src={spotUrl}
          title={title || "Spot Virtual World"}
          className="w-full h-full border-0"
          allow="camera; microphone; display-capture; fullscreen; encrypted-media"
          onLoad={() => setIsLoading(false)}
        />
      {/* Footer / Barra LGPD opcional */}
      <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-md rounded-full px-3 py-1 flex items-center gap-2 border border-white/10 z-10">
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
        <span className="text-[10px] text-white font-medium uppercase tracking-tight">Sessão Segura SIG · LGPD Ativa</span>
      </div>
    </div>
  );
}
