import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, ShieldCheck, Scale, Info, ScrollText, Clock, AlertTriangle, FileText } from "lucide-react";
import { ESG_CERTIFICATION_LEVELS, ESG_MANDATORY_REQUIREMENTS, ESG_CRITERIA_WEIGHTS } from "@/lib/esg-certification/ESGRegulation";
import { ANNUAL_AUDIT_CYCLE, AUDIT_REQUIREMENTS } from "@/lib/esg-certification/AuditProcess";
import { ESG_REVOCATION_RULES } from "@/lib/esg-certification/RevocationRules";
import { cn } from "@/lib/utils";

export function ESGCertificationCriteria() {
  return (
    <div className="space-y-10 animate-in fade-in duration-1000 pb-10">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Níveis de Certificação */}
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-10 pb-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-xl font-black text-slate-900 tracking-tighter uppercase flex items-center gap-3">
                  <ShieldCheck className="h-6 w-6 text-indigo-600" /> Níveis do Selo
                </CardTitle>
                <CardDescription className="text-xs font-medium italic">Baseado na pontuação ponderada E/S/G (ISO 14064)</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-10 pb-10 space-y-4">
            {ESG_CERTIFICATION_LEVELS.map((level, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-white border border-primary/5 shadow-sm group hover:scale-[1.02] transition-all">
                <div className="flex items-center gap-4">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white font-black", level.color)}>
                    {level.name[0]}
                  </div>
                  <span className="font-black text-slate-900 uppercase tracking-tight">{level.name}</span>
                </div>
                <Badge variant="outline" className="font-black text-[10px] tracking-widest">{level.minScore}+ Pts</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Requisitos Obrigatórios */}
        <Card className="border-none shadow-premium bg-slate-950 text-white rounded-[2.5rem] overflow-hidden relative group">
          <CardHeader className="p-10 pb-6 relative z-10">
            <CardTitle className="text-xl font-black text-white tracking-tighter uppercase flex items-center gap-3">
              <ScrollText className="h-6 w-6 text-amber-400" /> Requisitos Mandatórios
            </CardTitle>
            <CardDescription className="text-white/40 font-medium italic">Critérios mínimos para elegibilidade (ABNT PR2060)</CardDescription>
          </CardHeader>
          <CardContent className="px-10 pb-10 space-y-4 relative z-10">
            {ESG_MANDATORY_REQUIREMENTS.map((req, i) => (
              <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                <span className="text-[11px] font-bold text-white/80 leading-relaxed uppercase tracking-tight">{req}</span>
              </div>
            ))}
          </CardContent>
          <Info className="absolute -right-10 -bottom-10 h-48 w-48 text-white/5 group-hover:rotate-12 transition-transform duration-1000" />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Ciclo de Auditoria */}
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-8 pb-4">
            <CardTitle className="text-lg font-black text-slate-900 tracking-tighter uppercase flex items-center gap-3">
              <Clock className="h-5 w-5 text-indigo-600" /> Ciclo Anual {ANNUAL_AUDIT_CYCLE.year}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8 space-y-6">
            <div className="space-y-4">
              {ANNUAL_AUDIT_CYCLE.stages.map((s, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className={cn("w-2 h-2 rounded-full mt-1.5 shrink-0", s.completed ? "bg-emerald-500" : "bg-slate-200")} />
                  <div>
                    <p className={cn("text-[11px] font-black uppercase tracking-tight", s.completed ? "text-slate-900" : "text-slate-400")}>{s.stage}</p>
                    <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">{s.responsible}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-4 border-t border-primary/5">
              <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Prazo Final: {ANNUAL_AUDIT_CYCLE.deadline.toLocaleDateString('pt-BR')}</p>
            </div>
          </CardContent>
        </Card>

        {/* Evidências Requeridas */}
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-8 pb-4">
            <CardTitle className="text-lg font-black text-slate-900 tracking-tighter uppercase flex items-center gap-3">
              <FileText className="h-5 w-5 text-emerald-600" /> Documentação Fonte
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8 space-y-3">
            {AUDIT_REQUIREMENTS.map((req, i) => (
              <div key={i} className="flex items-center gap-3 text-[10px] font-bold text-slate-600 uppercase tracking-tight">
                <div className="w-1 h-1 bg-emerald-400 rounded-full" />
                {req}
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Regras de Revogação */}
        <Card className="border-none shadow-premium bg-rose-50 rounded-[2.5rem] overflow-hidden border border-rose-100">
          <CardHeader className="p-8 pb-4">
            <CardTitle className="text-lg font-black text-rose-900 tracking-tighter uppercase flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-rose-600" /> Compliance & Revogação
            </CardTitle>
          </CardHeader>
          <CardContent className="px-8 pb-8 space-y-4">
            {ESG_REVOCATION_RULES.map((rule, i) => (
              <div key={i} className="space-y-1">
                <p className="text-[10px] font-black text-rose-700 uppercase tracking-tight">{rule.cause}</p>
                <Badge variant="outline" className="bg-white border-rose-200 text-rose-600 text-[8px] font-black uppercase tracking-widest px-2 py-0">
                  {rule.severity}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Pesos das Dimensões */}
      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[3rem] overflow-hidden">
        <CardHeader className="p-10 pb-6">
           <CardTitle className="text-xl font-black text-slate-900 tracking-tighter uppercase flex items-center gap-3">
              <Scale className="h-6 w-6 text-indigo-600" /> Matriz de Ponderação (E40+S35+G25)
           </CardTitle>
        </CardHeader>
        <CardContent className="px-10 pb-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <DimensionWeight label="Ambiental (E)" weight={ESG_CRITERIA_WEIGHTS.ENVIRONMENTAL} color="bg-emerald-500" />
            <DimensionWeight label="Social (S)" weight={ESG_CRITERIA_WEIGHTS.SOCIAL} color="bg-indigo-500" />
            <DimensionWeight label="Governança (G)" weight={ESG_CRITERIA_WEIGHTS.GOVERNANCE} color="bg-slate-900" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DimensionWeight({ label, weight, color }: any) {
  return (
    <div className="space-y-4 text-center">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{label}</p>
      <div className="relative w-full aspect-square max-w-[120px] mx-auto flex items-center justify-center">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="8" className="text-slate-100" />
          <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="8" className={cn("transition-all duration-1000", color.replace('bg-', 'text-'))} strokeDasharray="282.7" strokeDashoffset={282.7 * (1 - weight)} />
        </svg>
        <span className="absolute text-2xl font-black text-slate-900 tracking-tighter">{(weight * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
}
