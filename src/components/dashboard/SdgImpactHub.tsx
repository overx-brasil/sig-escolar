import { GraduationCap, Users, ShieldCheck, Sparkles, Database } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const ODS_DATA = [
  {
    id: 4,
    title: "Educação de Qualidade",
    target: "Garantir a educação inclusiva e equitativa e de qualidade",
    icon: GraduationCap,
    color: "bg-[#C3192D]", // SDG 4 Red
    metrics: [
      { label: "Taxa de Alfabetização", value: 92, target: 100 },
      { label: "Acesso à Creche", value: 45, target: 60 },
      { label: "Inclusão Digital", value: 78, target: 100 },
    ],
  },
  {
    id: 10,
    title: "Redução das Desigualdades",
    target: "Promover a inclusão social de todos, independentemente da deficiência",
    icon: Users,
    color: "bg-[#E11484]", // SDG 10 Pink
    metrics: [
      { label: "Alunos com Deficiência (AEE)", value: 88, target: 100 },
      { label: "Cotas Sociais Preenchidas", value: 95, target: 100 },
    ],
  },
  {
    id: 16,
    title: "Paz, Justiça e Instituições Eficazes",
    target: "Desenvolver instituições eficazes, responsáveis e transparentes",
    icon: ShieldCheck,
    color: "bg-[#00689D]", // SDG 16 Blue
    metrics: [
      { label: "Transparência de Gastos", value: 100, target: 100 },
      { label: "Conformidade LGPD", value: 82, target: 100 },
    ],
  },
];

export function SdgImpactHub() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {ODS_DATA.map((ods) => {
        const Icon = ods.icon;
        return (
          <Card key={ods.id} className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden group hover:bg-white transition-all duration-500 hover:shadow-2xl">
            <div className={cn("p-8 text-white flex flex-col gap-4 relative overflow-hidden", ods.color)}>
               <div className="flex items-center justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
                     <Icon className="h-8 w-8" />
                  </div>
                  <Badge className="bg-white/20 text-white border-none rounded-full px-4 py-1 text-[10px] font-black uppercase tracking-widest">
                     OBJETIVO {ods.id}
                  </Badge>
               </div>
               <div>
                  <h3 className="text-xl font-black tracking-tighter uppercase leading-none mb-2">{ods.title}</h3>
                  <p className="text-[10px] font-bold text-white/70 uppercase leading-tight italic tracking-widest">{ods.target}</p>
               </div>
               <Sparkles className="absolute -right-12 -bottom-12 h-48 w-48 text-white/5 group-hover:rotate-45 transition-transform duration-1000" />
            </div>
            
            <CardContent className="p-8 space-y-6">
               {ods.metrics.map((m, idx) => (
                  <div key={idx} className="space-y-3">
                     <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{m.label}</span>
                        <span className="text-[10px] font-black text-indigo-950">{m.value}%</span>
                     </div>
                     <Progress value={m.value} className="h-1.5 bg-primary/5 [&>div]:bg-indigo-600 rounded-full" />
                     <div className="flex items-center justify-between pt-1">
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Progresso Municipal</span>
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Meta 2030: {m.target}%</span>
                     </div>
                  </div>
               ))}
               
               <div className="pt-6 border-t border-primary/5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                     <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Dados Sincronizados</span>
                  </div>
                  <Database className="h-4 w-4 text-primary/20" />
               </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
