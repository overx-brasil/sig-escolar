import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ShieldCheck, Lock, Leaf, Landmark, AlertTriangle, FileText, Zap, Globe, ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

export function ComplianceAnalytics() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  const domains = [
    { 
      id: "lgpd", 
      name: "Conformidade LGPD", 
      score: 100, 
      status: "Protegido", 
      icon: Lock, 
      color: "emerald",
      details: "Audit-Log ativo, Criptografia PQC Dilithium, Consentimento Centralizado."
    },
    { 
      id: "fiscal", 
      name: "Transparência Fiscal", 
      score: 95, 
      status: "Auditado", 
      icon: Landmark, 
      color: "indigo",
      details: "Integração SICONFI (IBGE: 2312205) sincronizada."
    },
    { 
      id: "esg", 
      name: "ESG & Sustentabilidade", 
      score: 82, 
      status: "Em Otimização", 
      icon: Leaf, 
      color: "amber",
      details: "Paperless 92%. Falta logística reversa de resíduos eletrônicos (Patrimônio)."
    }
  ];

  if (loading) return (
    <div className="space-y-8 animate-pulse p-4">
      <div className="h-40 bg-white/5 rounded-[3rem]" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="h-64 bg-white/5 rounded-[2.5rem]" />
        <div className="h-64 bg-white/5 rounded-[2.5rem]" />
        <div className="h-64 bg-white/5 rounded-[2.5rem]" />
      </div>
    </div>
  );

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      
      {/* Federal Audit Readiness Hero */}
      <div className="p-10 rounded-[3rem] bg-slate-950 text-white border border-white/5 relative overflow-hidden group shadow-2xl">
         <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-primary/5 to-transparent pointer-events-none" />
         
         <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
            <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-emerald-600 shadow-2xl group-hover:rotate-6 transition-transform">
               <ShieldCheck className="h-10 w-10 animate-pulse" />
            </div>
            <div className="flex-1 space-y-3">
               <h3 className="text-3xl font-black tracking-tighter uppercase italic">Status SIG-C: <span className="text-emerald-400">Totalmente Conforme</span></h3>
               <p className="text-sm text-white/50 font-medium max-w-4xl leading-relaxed">
                  "O ecossistema municipal de Santa Quitéria - CE opera sob o Framework SIG-C. A integridade dos dados, a transparência fiscal e as metas ambientais estão sendo monitoradas em tempo real por agentes agênticos integrados ao MEC/FNDE."
               </p>
               <div className="flex gap-3 pt-2">
                  <Badge className="bg-emerald-500/20 text-emerald-400 border-none rounded-xl px-4 py-1 text-[9px] font-black uppercase tracking-widest">Dossiê Federal Pronto</Badge>
                  <Badge className="bg-white/10 text-white/60 border-none rounded-xl px-4 py-1 text-[9px] font-black uppercase tracking-widest leading-none flex items-center gap-2">
                     <Globe className="h-3 w-3" /> Transparência Ativa
                  </Badge>
               </div>
            </div>
            <button className="h-14 px-10 rounded-2xl bg-white text-slate-950 font-black uppercase text-[10px] tracking-widest hover:bg-emerald-50 active:scale-95 transition-all shadow-lg flex items-center gap-3">
               Gerar Dossiê Auditoria <ArrowRight className="h-4 w-4" />
            </button>
         </div>
      </div>

      {/* Compliance Domains Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         {domains.map((domain) => (
           <Card key={domain.id} className="rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden group hover:border-primary/20 transition-all">
              <CardContent className="p-8 space-y-6">
                 <div className="flex items-start justify-between">
                    <div className={cn(
                      "w-12 h-12 rounded-[1.2rem] flex items-center justify-center shadow-lg",
                      domain.color === "emerald" ? "bg-emerald-500/10 text-emerald-600" :
                      domain.color === "indigo" ? "bg-indigo-500/10 text-indigo-600" : "bg-amber-500/10 text-amber-600"
                    )}>
                       <domain.icon className="h-6 w-6" />
                    </div>
                    <Badge variant="outline" className="rounded-full border-primary/5 text-[9px] font-black uppercase tracking-widest text-muted-foreground">{domain.status}</Badge>
                 </div>
                 
                 <div className="space-y-2">
                    <h4 className="text-base font-black uppercase tracking-tight">{domain.name}</h4>
                    <p className="text-[10px] text-muted-foreground font-bold italic leading-relaxed">{domain.details}</p>
                 </div>

                 <div className="space-y-2 pt-4">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                       <span className="text-muted-foreground">Índice Geral</span>
                       <span className={cn(
                         domain.color === "emerald" ? "text-emerald-600" :
                         domain.color === "indigo" ? "text-indigo-600" : "text-amber-600"
                       )}>{domain.score}%</span>
                    </div>
                    <Progress value={domain.score} className="h-2 bg-slate-50" color={domain.color} />
                 </div>
              </CardContent>
           </Card>
         ))}
      </div>

      {/* Strategic Risk Matrix (Agentic View) */}
      <Card className="rounded-[3rem] border-primary/5 shadow-premium overflow-hidden">
         <CardHeader className="bg-primary/[0.02] p-10 border-b border-primary/5">
            <CardTitle className="text-xl font-black uppercase tracking-tighter flex items-center gap-3">
               <Zap className="h-6 w-6 text-indigo-600" /> Matriz de Riscos Detectada (Agente IA)
            </CardTitle>
            <CardDescription className="text-xs">Análise transversa de integridade logístico-financeira realizada em Jan/2026.</CardDescription>
         </CardHeader>
         <CardContent className="p-10">
            <div className="space-y-6">
               {[
                 { id: "r1", risk: "Desvio de Rota em Transporte Rural", impact: "Alto (Mecanizado)", status: "mitigated", trend: "down", label: "Protocolo de Segurança Ativo" },
                 { id: "r2", risk: "Glosa de Verba PNAE - Agricultura Familiar", impact: "Moderado", status: "monitoring", trend: "up", label: "Aumentar Compras Locais" },
                 { id: "r3", risk: "Discrepância de Almoxarifado (Limpeza)", impact: "Baixo", status: "secure", trend: "stable", label: "Ajuste Realizado" }
               ].map((item) => (
                 <div key={item.id} className="p-6 rounded-3xl border border-primary/5 flex items-center justify-between gap-10 hover:bg-slate-50 transition-all">
                    <div className="flex items-center gap-6">
                       <div className={cn(
                         "w-10 h-10 rounded-xl flex items-center justify-center",
                         item.status === "mitigated" ? "bg-indigo-500/10 text-indigo-600" : 
                         item.status === "monitoring" ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"
                       )}>
                          {item.status === "monitoring" ? <AlertTriangle className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                       </div>
                       <div>
                          <p className="text-xs font-black uppercase tracking-tight">{item.risk}</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">{item.label}</p>
                       </div>
                    </div>
                    <div className="flex items-center gap-8 text-right">
                       <div className="hidden md:block">
                          <p className="text-[8px] font-black uppercase tracking-widest text-muted-foreground mb-1">Impacto Financeiro</p>
                          <p className="text-xs font-black uppercase tracking-tight italic opacity-60">{item.impact}</p>
                       </div>
                       <div className="w-32">
                          <Badge className={cn(
                            "rounded-lg px-4 py-1 text-[9px] font-black uppercase tracking-widest w-full justify-center",
                            item.status === "mitigated" ? "bg-indigo-600" : 
                            item.status === "monitoring" ? "bg-amber-500" : "bg-emerald-600"
                          )}>
                             {item.status === "monitoring" ? "Consultoria" : "Estável"}
                          </Badge>
                       </div>
                    </div>
                 </div>
               ))}
            </div>
         </CardContent>
      </Card>
    </div>
  );
}
