
import { 
  ShieldAlert, ShieldCheck, Gavel, FileCheck, ArrowRight,
  Database, Zap, Building2, UserCheck
} from 'lucide-react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const ContractGovernanceWidget = () => {
  const complianceStats = {
    totalContracts: 42,
    sanctionedSuppliers: 1, // Critical alert
    pendingPublication: 3,
    fiscalDesignated: 38,
    activeGuarantees: 35
  };

  const sanctionedSuppliersList = [
    { name: "Construções Delta Ltda", cnpj: "12.345.678/0001-90", type: "CEIS", date: "2024-03-15" }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* CEIS/CNEP Monitor */}
        <Card className="rounded-[2.5rem] border-none bg-slate-950 text-white p-8 relative overflow-hidden group shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-rose-600/10 via-transparent to-transparent pointer-events-none" />
           <div className="relative z-10 space-y-6">
              <div className="flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-lg">
                       <ShieldAlert className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-rose-400">Monitor CEIS / CNEP</h3>
                 </div>
                 <Badge className="bg-rose-500 text-white border-none px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest animate-pulse">Crítico</Badge>
              </div>

              <div className="space-y-4">
                 <p className="text-[10px] font-medium text-white/40 uppercase tracking-[0.2em] italic">Cruzamento em tempo real com Portal da Transparência</p>
                 {sanctionedSuppliersList.map((s, i) => (
                    <div key={i} className="p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all group/item">
                       <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-black uppercase tracking-tight">{s.name}</span>
                          <span className="text-[8px] font-black bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded-full">{s.type}</span>
                       </div>
                       <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest">CNPJ: {s.cnpj}</p>
                       <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2">
                          <span className="text-[8px] font-black text-rose-400/60 uppercase">Vigência: {s.date}</span>
                          <Button variant="link" className="h-auto p-0 text-white hover:text-rose-400 text-[8px] font-black uppercase tracking-widest flex items-center gap-1">
                             Ver Contrato <ArrowRight className="h-2 w-2" />
                          </Button>
                       </div>
                    </div>
                 ))}
              </div>
           </div>
           <Gavel className="absolute -right-10 -bottom-10 h-48 w-48 text-white/[0.03] group-hover:rotate-12 transition-all duration-700" />
        </Card>

        {/* PNCP Publication Monitor */}
        <Card className="rounded-[2.5rem] border-none bg-white shadow-premium p-8 relative overflow-hidden group">
           <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 via-transparent to-transparent pointer-events-none" />
           <div className="relative z-10 space-y-6">
              <div className="flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg">
                       <Database className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-slate-900">Transparência PNCP</h3>
                 </div>
                 <Badge className="bg-emerald-500/10 text-emerald-600 border-none px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">94% OK</Badge>
              </div>

              <div className="space-y-4">
                 <div className="flex justify-between items-end">
                    <div className="space-y-1">
                       <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Contratos Publicados</span>
                       <p className="text-2xl font-black text-slate-950 tracking-tighter">39 <span className="text-xs text-muted-foreground opacity-40">/ {complianceStats.totalContracts}</span></p>
                    </div>
                    <div className="text-right">
                       <span className="text-[9px] font-black text-rose-600 uppercase tracking-widest leading-none">3 Pendentes</span>
                    </div>
                 </div>
                 <Progress value={94} className="h-1.5" />
                 <p className="text-[9px] text-muted-foreground font-medium italic leading-relaxed">
                    Sincronização automática com o Portal Nacional de Contratações Públicas (Lei 14.133).
                 </p>
                 <Button className="w-full h-11 bg-slate-950 hover:bg-slate-800 text-white rounded-xl font-black text-[9px] uppercase tracking-widest transition-all active:scale-95">
                    Sincronizar PNCP Agora
                 </Button>
              </div>
           </div>
           <ShieldCheck className="absolute -right-10 -bottom-10 h-48 w-48 text-primary/[0.03] group-hover:scale-110 transition-all duration-700" />
        </Card>
      </div>

      {/* Strategic Badges for Contracts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
         {[
           { label: "Fiscal de Contrato", value: "92%", icon: UserCheck, color: "text-blue-600", bg: "bg-blue-50" },
           { label: "Garantia de Execução", value: "85%", icon: FileCheck, color: "text-purple-600", bg: "bg-purple-50" },
           { label: "Vigência Residual", value: "6.4m", icon: Zap, color: "text-amber-600", bg: "bg-amber-50" },
           { label: "Fornecedores Ativos", value: "28", icon: Building2, color: "text-emerald-600", bg: "bg-emerald-50" },
         ].map((stat, i) => (
           <div key={i} className="p-5 rounded-3xl bg-white border border-primary/5 shadow-soft flex items-center gap-4 group hover:shadow-md transition-all">
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", stat.bg)}>
                 <stat.icon className={cn("h-5 w-5", stat.color)} />
              </div>
              <div>
                 <p className="text-lg font-black text-slate-950 tracking-tighter leading-none">{stat.value}</p>
                 <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mt-1">{stat.label}</p>
              </div>
           </div>
         ))}
      </div>
    </div>
  );
};
