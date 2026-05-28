import { GraduationCap, Users, BookOpen, MessageSquare, ShieldCheck, ArrowRight, Globe, Zap, Info, Activity } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface HubOption {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  badge?: string;
}

const HUB_OPTIONS: HubOption[] = [
  {
    id: "class",
    title: "Aula Imersiva",
    description: "Espaço pedagógico 3D para turmas e professores.",
    icon: <GraduationCap className="h-5 w-5" />,
    color: "from-blue-500 to-indigo-600",
    badge: "BETA"
  },
  {
    id: "meeting",
    title: "Reunião Pais/Mestres",
    description: "Ambiente privado com visualização de dados do aluno.",
    icon: <Users className="h-5 w-5" />,
    color: "from-purple-500 to-pink-600"
  },
  {
    id: "training",
    title: "Centro de Treinamento",
    description: "Cursos e tutoriais interativos sobre o SIG Escolar.",
    icon: <BookOpen className="h-5 w-5" />,
    color: "from-emerald-500 to-teal-600"
  },
  {
    id: "support",
    title: "Atendimento & Suporte",
    description: "Concierge virtual para auxílio técnico em tempo real.",
    icon: <MessageSquare className="h-5 w-5" />,
    color: "from-orange-500 to-amber-600"
  }
];

interface SpotHubSelectorProps {
  onSelect: (id: string) => void;
  selectedId?: string;
  className?: string;
}

export function SpotHubSelector({ onSelect, selectedId, className }: SpotHubSelectorProps) {
  return (
    <div className={cn("grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6", className)}>
      {HUB_OPTIONS.map((option) => (
        <label 
          key={option.id}
          className={cn(
            "group relative flex flex-col p-6 rounded-[2rem] border-2 cursor-pointer transition-all duration-500 overflow-hidden",
            "bg-white/70 backdrop-blur-md shadow-premium hover:shadow-2xl hover:-translate-y-1",
            selectedId === option.id 
              ? "border-primary ring-4 ring-primary/10" 
              : "border-primary/5 hover:border-primary/30"
          )}
          onClick={() => onSelect(option.id)}
        >
          {/* Spatial Glow Effect */}
          <div className={cn(
            "absolute -right-8 -top-8 w-24 h-24 rounded-full blur-3xl opacity-10 transition-opacity group-hover:opacity-30 bg-gradient-to-br",
            option.color
          )} />

          <div className="relative z-10 flex flex-col h-full">
            <div className={cn(
              "w-12 h-12 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg transform transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6 bg-gradient-to-br",
              option.color
            )}>
              {option.icon}
            </div>

            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-black text-foreground tracking-tight underline-offset-4 group-hover:underline">{option.title}</h3>
              {option.badge && (
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/10 rounded-full text-[9px] font-black h-4 px-1.5 uppercase tracking-widest">
                  {option.badge}
                </Badge>
              )}
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed font-medium mb-6 flex-1">
              {option.description}
            </p>
            
            <div className="flex items-center text-[10px] font-black text-primary uppercase tracking-widest gap-2 transform translate-x-0 group-hover:translate-x-1 transition-transform">
              ENVIAR CHAMADA <ArrowRight className="h-3 w-3" />
            </div>
          </div>
        </label>
      ))}
    </div>
  );
}

export function SpotGovernanceStatus() {
  return (
    <div className="relative overflow-hidden p-6 rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-950 text-white shadow-premium border border-white/10 group">
       <div className="absolute right-[-10%] top-[-20%] opacity-10 group-hover:opacity-20 transition-opacity">
          <Globe className="h-48 w-48 animate-pulse-slow" />
       </div>
       
       <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 flex items-center justify-center shadow-inner group-hover:rotate-6 transition-transform">
               <ShieldCheck className="h-7 w-7 text-emerald-400" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                 <p className="text-lg font-black tracking-tight uppercase">Soberania Digital & Governança</p>
                 <Badge variant="outline" className="text-[9px] font-black border-emerald-400 text-emerald-400 rounded-full h-4 px-1.5">LGPD OK</Badge>
                 <Badge variant="outline" className="text-[9px] font-black border-amber-400 text-amber-400 rounded-full h-4 px-1.5 flex items-center gap-1">
                    <Zap className="h-2 w-2 fill-current" /> QUIP ACTIVE
                 </Badge>
              </div>
              <p className="text-xs text-indigo-100/60 font-medium max-w-lg leading-relaxed">
                 Ambiente 100% isolado via rede <strong>Quip Network</strong>. 
                 <span className="text-amber-400/80 ml-1">Nodes ativos minerando SIG-C tokens via transparência logística.</span>
              </p>
            </div>
          </div>
          
          <div className="flex flex-col gap-2 w-full md:w-auto">
             <div className="flex items-center gap-3">
                <Button variant="outline" className="flex-1 md:flex-none h-11 bg-transparent border-white/20 text-white hover:bg-white/10 rounded-xl font-bold text-xs gap-2">
                   <Info className="h-4 w-4" /> Diretrizes
                </Button>
                <Button className="flex-1 md:flex-none h-11 bg-white text-indigo-950 hover:bg-white/90 rounded-xl font-bold text-xs gap-2 shadow-lg active:scale-95 transition-all">
                   Certificar Ambiente <Zap className="h-4 w-4 fill-current" />
                </Button>
             </div>
             <div className="flex items-center justify-center md:justify-end gap-3 px-2">
                <p className="text-[8px] font-black text-white/40 uppercase tracking-[0.2em] flex items-center gap-2">
                   <Activity className="h-2 w-2 text-emerald-500 animate-pulse" /> Rede Quip: Connected
                </p>
             </div>
          </div>
       </div>
    </div>
  );
}
