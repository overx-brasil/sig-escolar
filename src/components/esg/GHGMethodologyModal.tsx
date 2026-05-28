import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { GHG_FACT_SHEETS } from "@/lib/esg-certification/GHGFactSheets";
import { BookOpen, Calendar, Info, ShieldCheck, Database } from "lucide-react";

export function GHGMethodologyModal({ children }: { children: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[800px] p-0 bg-white border-primary/10 rounded-[2.5rem] overflow-hidden shadow-premium">
        <div className="bg-emerald-950 p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <BookOpen className="h-32 w-32" />
          </div>
          <DialogHeader className="relative z-10 space-y-3">
            <Badge className="bg-emerald-500/20 text-emerald-400 border-none w-fit px-3 text-[9px] font-black uppercase tracking-widest">
              Memorial de Cálculo (Gap #331)
            </Badge>
            <DialogTitle className="text-2xl font-black tracking-tighter uppercase">
              Fichas Técnicas de Emissão
            </DialogTitle>
            <p className="text-xs text-emerald-100/60 font-medium leading-relaxed max-w-md">
              Detalhamento dos fatores de emissão, fontes normativas e metodologias 
              utilizadas para o cálculo do inventário GEE conforme o GHG Protocol Brasil.
            </p>
          </DialogHeader>
        </div>

        <div className="p-8 max-h-[60vh] overflow-y-auto space-y-6">
          {GHG_FACT_SHEETS.map((sheet) => (
            <div key={sheet.id} className="p-6 rounded-[2rem] bg-slate-50 border border-primary/5 hover:bg-white hover:shadow-soft transition-all group">
              <div className="flex items-start justify-between mb-4">
                <div className="space-y-1">
                   <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{sheet.category}</span>
                      <span className="h-1 w-1 rounded-full bg-slate-300" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{sheet.id}</span>
                   </div>
                   <h4 className="text-lg font-black text-slate-950 uppercase tracking-tight">{sheet.description}</h4>
                </div>
                <div className="text-right">
                   <p className="text-xl font-black text-emerald-600 tracking-tighter leading-none">{sheet.factor}</p>
                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">{sheet.unit}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200/60">
                 <div className="flex items-start gap-3">
                    <Database className="h-4 w-4 text-slate-400 mt-0.5" />
                    <div>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Fonte Primária</p>
                       <p className="text-[11px] font-bold text-slate-700">{sheet.source}</p>
                    </div>
                 </div>
                 <div className="flex items-start gap-3">
                    <Calendar className="h-4 w-4 text-slate-400 mt-0.5" />
                    <div>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Última Atualização</p>
                       <p className="text-[11px] font-bold text-slate-700">{sheet.lastUpdate}</p>
                    </div>
                 </div>
              </div>

              <div className="mt-4 p-4 rounded-xl bg-white/50 border border-primary/5 text-[11px] font-medium text-slate-600 italic">
                 <strong>Metodologia:</strong> {sheet.methodology}
              </div>
            </div>
          ))}
        </div>

        <div className="p-8 bg-slate-50 border-t border-primary/5 flex items-center justify-between">
           <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                 Padrão de Qualidade de Dados (DQA) - Tier 1 (MCTI)
              </p>
           </div>
           <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest border-emerald-200 text-emerald-700 px-3">Audit Ready</Badge>
        </div>
      </DialogContent>
    </Dialog>
  );
}
