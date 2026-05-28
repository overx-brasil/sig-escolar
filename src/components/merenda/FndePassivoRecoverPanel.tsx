import React, { useState } from 'react';
import { 
  ShieldAlert, CheckCircle, FileText, 
  Upload, Search, ArrowRight, Download, Play, 
  History, Scale, Briefcase
} from 'lucide-react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const FndePassivoRecoverPanel = () => {
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  const pendingYears = [
    { year: 2021, status: 'crítico', progress: 15, risk: 1250000, documents: 12, missing: 8 },
    { year: 2022, status: 'pendente', progress: 45, risk: 840000, documents: 14, missing: 5 },
    { year: 2023, status: 'em_analise', progress: 85, risk: 120000, documents: 15, missing: 1 },
    { year: 2024, status: 'conforme', progress: 100, risk: 0, documents: 15, missing: 0 },
  ];

  const portariaChecks = [
    { id: 1, label: "Relatório de Execução PNAE consolidado", status: true },
    { id: 2, label: "Notas Fiscais eletrônicas validadas (XML)", status: false },
    { id: 3, label: "Parecer do Conselho de Alimentação Escolar (CAE)", status: false },
    { id: 4, label: "Demonstrativo de Agricultura Familiar (30%)", status: true },
    { id: 5, label: "Atestados de Recebimento georreferenciados", status: false },
    { id: 6, label: "Extratos Bancários conciliados", status: true },
  ];

  const handleStartRecovery = (year: number) => {
    toast.info(`Iniciando motor de recuperação para o exercício ${year}...`, {
      description: "Cruzando dados históricos com regras da Portaria 1.146/2024.",
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h2 className="text-3xl font-black text-slate-950 tracking-tighter uppercase flex items-center gap-3">
            <History className="h-8 w-8 text-rose-600" /> Recuperação de Passivo FNDE
          </h2>
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest italic">
            Regularização de Prestações de Contas — Portaria FNDE 1.146/2024
          </p>
        </div>
        <Badge className="bg-rose-500/10 text-rose-600 border-none px-4 py-1 text-[10px] font-black uppercase tracking-widest animate-pulse">
          Alerta: R$ 2.2M em Risco de Glosa
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {pendingYears.map((item) => (
          <Card 
            key={item.year} 
            onClick={() => setSelectedYear(item.year)}
            className={cn(
              "rounded-[2.5rem] border-2 transition-all cursor-pointer group relative overflow-hidden",
              selectedYear === item.year ? "border-primary shadow-xl bg-primary/5" : "border-primary/5 hover:border-primary/20 bg-white"
            )}
          >
            <div className="p-8 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-4xl font-black text-slate-950 tracking-tighter">{item.year}</span>
                <div className={cn(
                  "w-3 h-3 rounded-full",
                  item.status === 'crítico' ? "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]" : 
                  item.status === 'pendente' ? "bg-amber-500" : 
                  item.status === 'em_analise' ? "bg-blue-500" : "bg-emerald-500"
                )} />
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  <span>Progresso</span>
                  <span>{item.progress}%</span>
                </div>
                <Progress value={item.progress} className="h-1.5" />
              </div>

              <div className="pt-4 flex flex-col gap-1">
                <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Risco Estimado</span>
                <span className={cn("text-lg font-black", item.risk > 0 ? "text-rose-600" : "text-emerald-600")}>
                  R$ {item.risk.toLocaleString('pt-BR')}
                </span>
              </div>

              <div className="pt-4 border-t border-primary/5 flex items-center justify-between">
                <div className="flex flex-col">
                   <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Docs Faltantes</span>
                   <span className="text-sm font-black text-slate-950">{item.missing} de {item.documents}</span>
                </div>
                <ArrowRight className="h-5 w-5 text-primary opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {selectedYear && (
        <div className="grid lg:grid-cols-12 gap-8 animate-in slide-in-from-bottom-4 duration-500">
          <Card className="lg:col-span-8 rounded-[3rem] border-none bg-white shadow-premium overflow-hidden">
            <div className="p-10 border-b border-primary/5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-lg">
                  <FileText className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-950 uppercase tracking-tighter">Checklist de Regularização {selectedYear}</h3>
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Requisitos Obrigatórios para Saneamento de Glosa</p>
                </div>
              </div>
              <Button 
                onClick={() => handleStartRecovery(selectedYear)}
                className="h-12 bg-slate-950 text-white rounded-2xl px-6 font-black text-[10px] uppercase tracking-widest shadow-xl hover:bg-slate-800"
              >
                <Play className="h-4 w-4 mr-2 fill-current" /> Sincronizar FNDE
              </Button>
            </div>
            
            <div className="p-0">
              <table className="w-full text-left">
                <thead className="bg-slate-50 font-black text-[9px] uppercase tracking-[0.2em] text-slate-400">
                  <tr>
                    <th className="px-10 py-5">Diretriz Portaria 1.146</th>
                    <th className="px-6 py-5 w-40 text-center">Status</th>
                    <th className="px-10 py-5 w-40 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary/5">
                  {portariaChecks.map((check) => (
                    <tr key={check.id} className="hover:bg-slate-50/50 transition-all group">
                      <td className="px-10 py-6 font-black text-slate-950 uppercase tracking-tight text-xs">{check.label}</td>
                      <td className="px-6 py-6 text-center">
                        {check.status ? (
                          <Badge className="bg-emerald-500/10 text-emerald-600 border-none px-3 py-1 rounded-full text-[9px] font-black uppercase">Homologado</Badge>
                        ) : (
                          <Badge className="bg-rose-500/10 text-rose-600 border-none px-3 py-1 rounded-full text-[9px] font-black uppercase">Pendente</Badge>
                        )}
                      </td>
                      <td className="px-10 py-6 text-right">
                         {!check.status ? (
                           <Button size="sm" variant="outline" className="h-9 rounded-xl border-primary/20 text-primary font-black text-[9px] uppercase hover:bg-primary hover:text-white transition-all">
                             <Upload className="h-3 w-3 mr-2" /> Upload
                           </Button>
                         ) : (
                           <Button size="sm" variant="ghost" className="h-9 rounded-xl text-muted-foreground font-black text-[9px] uppercase">
                             <CheckCircle className="h-3 w-3 mr-2" /> Ver
                           </Button>
                         )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="lg:col-span-4 space-y-6">
            <Card className="rounded-[3rem] border-none bg-slate-950 text-white p-10 relative overflow-hidden group shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-transparent pointer-events-none" />
              <div className="relative z-10 space-y-6">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-xl">
                       <Scale className="h-6 w-6 text-primary" />
                    </div>
                    <h4 className="text-sm font-black uppercase tracking-widest text-primary">Parecer Técnico AI</h4>
                 </div>
                 <p className="text-xs font-medium text-white/60 leading-relaxed italic border-l-2 border-primary/30 pl-4">
                   "O exercício de {selectedYear} apresenta um risco alto devido à falta de 8 XMLs de notas fiscais da Agricultura Familiar. Sugerimos o uso do SigEscolar Scan para recuperar as notas via Sefaz e vincular aos empenhos."
                 </p>
                 <Button className="w-full h-14 bg-primary hover:bg-primary/90 text-white rounded-[1.5rem] font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-primary/20 transition-all active:scale-95">
                    <Search className="h-4 w-4 mr-2" /> Localizar XMLs Perdidos
                 </Button>
              </div>
              <ShieldAlert className="absolute -right-10 -bottom-10 h-48 w-48 text-white/[0.03] group-hover:rotate-12 transition-all duration-700" />
            </Card>

            <Card className="rounded-[3rem] border-none bg-indigo-600 text-white p-10 shadow-premium relative overflow-hidden group">
               <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between">
                     <h4 className="text-sm font-black uppercase tracking-widest">Dossiê de Defesa</h4>
                     <Download className="h-5 w-5 opacity-50 group-hover:opacity-100 transition-all" />
                  </div>
                  <p className="text-xs font-medium text-white/80">Gerar dossiê completo para o SIGPC/FNDE com todas as evidências coletadas.</p>
                  <Button className="w-full h-12 bg-white text-indigo-600 hover:bg-white/90 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg">
                    Baixar Dossiê .PDF
                  </Button>
               </div>
               <Briefcase className="absolute -right-10 -bottom-10 h-48 w-48 text-white/[0.05] group-hover:scale-110 transition-all duration-700" />
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
