import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Beaker, BookOpen, Scale, Globe, FileCheck } from "lucide-react";
import { ESG_TECHNICAL_MEMORIAL } from "@/lib/esgHelpers";

export default function ESGEmissionFactorsTab() {
  return (
    <div className="space-y-6">
      <Card className="border-none bg-white/70 backdrop-blur-md rounded-[2.5rem] shadow-premium">
        <CardHeader className="px-8 pt-8 pb-4">
          <CardTitle className="text-xl font-black flex items-center gap-3 uppercase tracking-tighter text-slate-950">
            <BookOpen className="h-6 w-6 text-emerald-600" />
            Memorial de Cálculo Técnico — MRV Escolar
          </CardTitle>
          <p className="text-[11px] text-muted-foreground font-bold italic leading-relaxed max-w-4xl mt-2">
            Este documento consolida a metodologia para a quantificação das emissões de Gases de Efeito Estufa (GEE),
            alinhada às diretrizes do IPCC AR6 (GWP 100 anos) e ao Programa Brasileiro GHG Protocol.
            Estes 12 fatores padronizados garantem a rastreabilidade e auditabilidade exigidas para certificação.
          </p>
        </CardHeader>
        <CardContent className="p-8 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ESG_TECHNICAL_MEMORIAL.map((f) => (
              <div key={f.id} className="p-6 rounded-[1.5rem] bg-slate-50 border border-primary/5 hover:bg-white hover:shadow-lg transition-all group">
                <div className="flex items-start justify-between mb-4">
                  <Badge className="bg-emerald-100 text-emerald-700 border-none rounded-md px-2 py-0.5 text-[9px] font-black uppercase tracking-widest">
                    {f.id}
                  </Badge>
                  <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                    <Scale className="h-3 w-3" /> {f.uncertainty}
                  </span>
                </div>
                
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight mb-1">{f.name}</h4>
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mb-4">{f.scope}</p>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-primary/5 pb-2">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Fator</span>
                    <span className="text-xs font-black text-indigo-600">{f.factor}</span>
                  </div>
                  
                  <div className="flex items-center justify-between border-b border-primary/5 pb-2">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">GWP / Metríca</span>
                    <span className="text-[10px] font-bold text-slate-700">{f.gwp}</span>
                  </div>
                  
                  <div className="space-y-1 pb-2">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                      <Globe className="h-3 w-3" /> Fonte Normativa
                    </span>
                    <p className="text-[10px] font-bold text-slate-600">{f.source}</p>
                  </div>

                  <div className="space-y-1 bg-white p-3 rounded-xl border border-primary/5">
                    <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1">
                      <Beaker className="h-3 w-3" /> Fórmula (MRV)
                    </span>
                    <p className="text-[9px] font-mono text-slate-700 leading-tight">{f.formula}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      
      <div className="p-6 rounded-[2rem] bg-indigo-50 border border-indigo-100 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm shrink-0">
          <FileCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[10px] font-black text-indigo-900 uppercase tracking-widest">Validade Técnica</p>
          <p className="text-[10px] text-indigo-800/70 font-bold italic mt-1">
            Os fatores de emissão listados neste memorial técnico constituem a base oficial de cálculo do SIGESCOLAR v3.0, 
            atendendo aos requisitos de reporte estabelecidos no art. 14 da Lei 15.042/2024 (Mercado de Carbono).
          </p>
        </div>
      </div>
    </div>
  );
}
