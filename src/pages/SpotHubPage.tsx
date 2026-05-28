import { useState } from "react";
import { PageTransition } from "@/components/ui/page-transition";
import { AccessibilityBar } from "@/components/AccessibilityBar";
import { SpotHubSelector, SpotGovernanceStatus } from "@/components/spot/SpotHubSelector";
import { SpotWorldEmbed } from "@/components/spot/SpotWorldEmbed";
import { Globe, ArrowLeft, Info, HelpCircle, Sparkles, MessageSquare, UserPlus, FileBarChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function SpotHubPage() {
  const [selectedHub, setSelectedHub] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const HUB_WORLDS: Record<string, string> = {
    class: "demo-classroom-123",
    meeting: "demo-meeting-room-456",
    training: "demo-training-center-789",
    support: "demo-support-lobby-000",
  };

  const currentWorldId = selectedHub ? HUB_WORLDS[selectedHub] : null;

  const handleSpotAction = async (action: string, data?: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      await supabase.from('spot_lgpd_logs' as any).insert({
        user_id: user.id,
        action: action,
        details: data,
        ip_address: '127.0.0.1'
      });
      
      toast.success("Acesso 3D gravado no painel LGPD de Auditoria!", { id: "spot-access-log" });
      queryClient.invalidateQueries({ queryKey: ["spot-lgpd-logs"] });
    } catch (err) {
      console.error("Falha ao registrar log:", err);
    }
  };

  return (
    <PageTransition>
      <AccessibilityBar />
      <div className="space-y-8 animate-in fade-in duration-700">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-black text-foreground tracking-tighter flex items-center gap-3">
               <Globe className="h-8 w-8 text-primary animate-pulse-slow" /> Mundos Virtuais <span className="text-primary italic">Spot</span>
            </h1>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              Ecossistema imersivo para educação, reuniões e treinamento municipal
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/10 rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase tracking-tighter shadow-sm">
                Versão 2.4 (SoE)
              </Badge>
            </p>
          </div>
          
          <div className="flex items-center gap-2">
             {selectedHub ? (
               <Button variant="outline" onClick={() => setSelectedHub(null)} className="h-11 gap-2 border-primary/10 hover:bg-white hover:text-primary rounded-2xl transition-all shadow-sm font-bold text-xs">
                 <ArrowLeft className="h-4 w-4" /> Voltar ao Hub
               </Button>
             ) : (
                <div className="flex bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium">
                   <button className="p-2.5 hover:bg-white rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95 shadow-sm hover:shadow-md">
                      <HelpCircle className="h-5 w-5" />
                   </button>
                </div>
             )}
          </div>
        </div>

        {!selectedHub ? (
          <div className="space-y-10">
            {/* Spotlight Banner */}
            <div className="relative overflow-hidden p-8 rounded-[2.5rem] bg-gradient-to-br from-indigo-50 to-blue-50 border border-primary/5 shadow-premium group">
               <div className="absolute right-[-2%] top-[-10%] opacity-5 rotate-12 group-hover:rotate-6 transition-transform duration-1000">
                  <Sparkles className="h-40 w-40" />
               </div>
               <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
                  <div className="w-16 h-16 rounded-[2rem] bg-white flex items-center justify-center text-primary shadow-lg border border-primary/10 shrink-0">
                     <Info className="h-8 w-8" />
                  </div>
                  <div className="space-y-2">
                     <h2 className="text-xl font-black text-slate-800 tracking-tight leading-none mb-1">Pronto para a Imersão Digital?</h2>
                     <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed">
                        Selecione um ambiente configurado pela Secretaria de Educação. Cada sessão gera indicadores de <strong>Presença Digital</strong> e contribui diretamente para as métricas de <strong>ESG Urbano</strong>.
                     </p>
                  </div>
                  <div className="md:ml-auto">
                     <Badge className="bg-emerald-500 text-white border-none shadow-premium px-6 py-2 rounded-2xl font-black text-[10px] uppercase tracking-widest leading-none h-auto">
                        Ambiente Seguro (SSL+)
                     </Badge>
                  </div>
               </div>
            </div>

            {/* Selector Central */}
            <div className="space-y-4">
               <div className="flex items-center gap-2 px-2">
                  <div className="h-px bg-primary/20 flex-1" />
                  <span className="text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em]">Diretório de Instâncias Disponíveis</span>
                  <div className="h-px bg-primary/20 flex-1" />
               </div>
               
               <SpotHubSelector 
                 onSelect={(id) => setSelectedHub(id)} 
                 selectedId={selectedHub || undefined} 
               />
            </div>

            {/* Governança / ESG */}
            <SpotGovernanceStatus />
          </div>
        ) : (
          <div className="space-y-8 animate-in zoom-in-[0.98] duration-500">
            {/* Visualizador de Mundo */}
            <div className="relative group">
               <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-indigo-600/20 rounded-[2.5rem] blur opacity-30 transition duration-1000 group-hover:opacity-100 group-hover:duration-200"></div>
               <div className="relative bg-white rounded-[2rem] border border-primary/10 shadow-2xl overflow-hidden min-h-[500px]">
                  {currentWorldId && (
                    <SpotWorldEmbed 
                      worldId={currentWorldId} 
                      title={`Ambiente: ${selectedHub.toUpperCase()}`}
                      onUserAction={handleSpotAction}
                    />
                  )}
                  
                  {/* Floating Action Overlay */}
                  <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between pointer-events-none">
                     <Badge className="bg-slate-900/80 backdrop-blur-md text-white border-none px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl flex gap-2 items-center pointer-events-auto">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> SESSÃO ATIVA
                     </Badge>
                     
                     <div className="flex gap-2 pointer-events-auto">
                        <Button size="sm" variant="outline" className="bg-white/80 backdrop-blur-md border-none rounded-xl h-10 px-4 font-bold text-[10px] uppercase tracking-widest shadow-lg active:scale-95 transition-all">
                           <MessageSquare className="h-3.5 w-3.5 mr-2" /> CHAT
                        </Button>
                        <Button size="sm" className="bg-primary/90 backdrop-blur-md border-none rounded-xl h-10 px-4 font-bold text-[10px] uppercase tracking-widest shadow-lg active:scale-95 transition-all">
                           EXPANDIR (Fullscreen)
                        </Button>
                     </div>
                  </div>
               </div>
            </div>

            {/* Status Panel Details */}
            <div className="p-8 rounded-[2rem] bg-white/40 backdrop-blur-md border border-primary/5 shadow-premium flex flex-col md:flex-row gap-8 items-center relative overflow-hidden">
               <div className="absolute left-0 bottom-0 opacity-5 pointer-events-none">
                  <Sparkles className="h-32 w-32" />
               </div>
               
               <div className="flex-1 space-y-3 relative z-10 text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-2">
                     <h2 className="text-2xl font-black capitalize tracking-tight">{selectedHub} Virtual</h2>
                     <Badge variant="secondary" className="bg-primary/10 text-primary border-none rounded-full px-2 h-4 text-[9px] font-black uppercase">Instância 001</Badge>
                  </div>
                  <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-2xl mx-auto md:mx-0">
                    Você está sincronizado com uma sessão dedicada. Toda atividade pedagógica está sendo transcrita e enviada ao <strong>SIG Auditoria</strong>. 
                    Mantenha a câmera ativa para o reconhecimento automático de presença baseado em reconhecimento facial seguro.
                  </p>
               </div>
               
               <div className="flex flex-col sm:flex-row gap-3 md:shrink-0 relative z-10 w-full sm:w-auto">
                 <Button variant="outline" className="h-12 px-6 border-primary/10 text-primary hover:bg-white rounded-2xl font-bold text-xs gap-3 shadow-sm transition-all hover:shadow-md">
                    <UserPlus className="h-4 w-4" /> Convidar Especialista
                 </Button>
                 <Button className="h-12 px-6 bg-primary text-white rounded-2xl font-bold text-xs gap-3 shadow-premium hover:shadow-xl transition-all active:scale-95">
                    <FileBarChart className="h-4 w-4" /> Relatório Presença
                 </Button>
               </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
