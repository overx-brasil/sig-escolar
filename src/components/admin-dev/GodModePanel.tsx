import { useGodModeStore, GodModeState } from "@/stores/useGodModeStore";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { 
  ShieldAlert, Globe, BrainCircuit, MessageCircle, 
  ActivitySquare, Fingerprint, ShieldCheck, Power, 
  Diamond, Sparkles 
} from "lucide-react";
import { cn } from "@/lib/utils";

export function GodModePanel() {
  const { modules, toggleModule, enableAll, disableAll } = useGodModeStore();

  const upsellConfigs: Array<{
    id: keyof GodModeState['modules'];
    title: string;
    description: string;
    icon: React.ElementType;
    color: string;
    priceTier: "Start" | "Premium" | "Enterprise";
  }> = [
    {
      id: "criminal_check",
      title: "Auditoria Criminal (Gov.br)",
      description: "Integração direta com PF/SNIC para validação de antecedentes criminais de professores e servidores.",
      icon: ShieldAlert,
      color: "text-rose-500",
      priceTier: "Enterprise"
    },
    {
      id: "spot_3d",
      title: "Metaverso Educativo Spot",
      description: "Hub imersivo 3D para Salas de Aula virtuais, Centros de Treinamento e Reuniões gamificadas.",
      icon: Globe,
      color: "text-indigo-500",
      priceTier: "Premium"
    },
    {
      id: "sig_ai",
      title: "Inteligência Artificial (SIG AI)",
      description: "Rede neural para previsibilidade de evasão, automação de relatórios e tutoria conversacional.",
      icon: BrainCircuit,
      color: "text-purple-500",
      priceTier: "Enterprise"
    },
    {
      id: "whatsapp_bot",
      title: "WhatsApp Bot Oficial",
      description: "Agente IA integrado ao WhatsApp Business API para comunicação e avisos emergenciais.",
      icon: MessageCircle,
      color: "text-emerald-500",
      priceTier: "Premium"
    },
    {
      id: "facial_recognition",
      title: "Reconhecimento Facial",
      description: "Integração de catracas biométricas baseadas em Visão Computacional para acesso avançado.",
      icon: Fingerprint,
      color: "text-cyan-500",
      priceTier: "Enterprise"
    },
    {
      id: "transparency_hub",
      title: "Hub de Transparência (EFGD)",
      description: "Painel público de dados abertos para cidadãos, auditado automaticamente segundo a EFGD.",
      icon: ActivitySquare,
      color: "text-blue-500",
      priceTier: "Start"
    },
    {
      id: "oidc_govbr",
      title: "Autenticação OIDC Gov.br",
      description: "Login federalizado Prata/Ouro para pais e alunos via Secretaria de Governo Digital.",
      icon: ShieldCheck,
      color: "text-emerald-600",
      priceTier: "Premium"
    }
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
      {/* Header Deus */}
      <div className="relative overflow-hidden p-10 rounded-[3rem] bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-white/10 shadow-2xl group">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
        <div className="absolute -right-20 -top-20 opacity-20 group-hover:rotate-12 transition-transform duration-1000">
          <Diamond className="w-96 h-96 text-indigo-500" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-[2rem] bg-white/5 border border-white/10 flex items-center justify-center text-white backdrop-blur-xl shadow-[0_0_50px_rgba(99,102,241,0.3)]">
              <Power className="h-10 w-10 text-indigo-400" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-black text-white tracking-tighter uppercase">God Mode</h1>
                <Badge className="bg-rose-500/20 text-rose-400 border-none px-3 py-1 text-[10px] uppercase font-black tracking-widest flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3" /> Upsell Hub
                </Badge>
              </div>
              <p className="text-slate-400 font-medium tracking-wide max-w-xl text-sm">
                Controle central da arquitetura SigEscolar. Ative extensões governamentais e painéis de IA para modelar os planos <strong className="text-white">Premium</strong> e <strong className="text-white">Enterprise</strong> comercializados aos municípios.
              </p>
            </div>
          </div>
          
          <div className="flex gap-4">
            <Button onClick={disableAll} variant="outline" className="bg-white/5 border-white/10 text-white hover:bg-white/10 rounded-2xl h-12 px-6 font-bold text-xs uppercase tracking-widest transition-all">
              Desligar Tudo
            </Button>
            <Button onClick={enableAll} className="bg-indigo-500 hover:bg-indigo-600 text-white border-none shadow-[0_0_30px_rgba(99,102,241,0.4)] rounded-2xl h-12 px-8 font-black text-xs uppercase tracking-widest transition-all">
              Habilitar Tudo
            </Button>
          </div>
        </div>
      </div>

      {/* Switches Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {upsellConfigs.map((config) => {
          const isActive = modules[config.id];
          const Icon = config.icon;
          
          return (
            <Card key={config.id} className={cn(
              "rounded-[2.5rem] border transition-all duration-500 overflow-hidden relative group",
              isActive ? "bg-white border-indigo-500/30 shadow-[0_10px_40px_-10px_rgba(99,102,241,0.2)]" : "bg-white/40 border-slate-200/50 grayscale-[0.3]"
            )}>
              <CardContent className="p-8 space-y-6">
                <div className="flex items-start justify-between">
                  <div className={cn(
                    "w-14 h-14 rounded-2xl flex items-center justify-center shadow-inner transition-colors",
                    isActive ? "bg-slate-50" : "bg-slate-100/50"
                  )}>
                    <Icon className={cn("h-7 w-7", isActive ? config.color : "text-slate-400")} />
                  </div>
                  <Badge variant="outline" className={cn(
                    "rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-widest leading-none border",
                    config.priceTier === "Enterprise" ? (isActive ? "bg-rose-50 border-rose-200 text-rose-600" : "bg-slate-100 text-slate-400 border-transparent") :
                    config.priceTier === "Premium" ? (isActive ? "bg-indigo-50 border-indigo-200 text-indigo-600" : "bg-slate-100 text-slate-400 border-transparent") :
                    (isActive ? "bg-slate-100 border-slate-200 text-slate-800" : "bg-slate-50 text-slate-400 border-transparent")
                  )}>
                    Plano {config.priceTier}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <h3 className={cn("text-lg font-black tracking-tight", isActive ? "text-slate-900" : "text-slate-500")}>
                    {config.title}
                  </h3>
                  <p className="text-sm font-medium text-slate-500/80 leading-relaxed min-h-[60px]">
                    {config.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-row items-center justify-between">
                  <span className={cn(
                    "text-[10px] font-black uppercase tracking-widest",
                    isActive ? "text-emerald-500" : "text-slate-400"
                  )}>
                    {isActive ? "Módulo Ativo" : "Bloqueado"}
                  </span>
                  {/* Using custom tailwind toggle styling to avoid switch component issues if missing */}
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={isActive} 
                      onChange={() => toggleModule(config.id)} 
                    />
                    <div className="w-14 h-7 background-transparent bg-slate-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-indigo-300 dark:peer-focus:ring-indigo-800 dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-1 after:left-1.5 after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-indigo-500"></div>
                  </label>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
