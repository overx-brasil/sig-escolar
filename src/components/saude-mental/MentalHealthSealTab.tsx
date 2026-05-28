import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2, XCircle, MinusCircle, Award, Shield, Info, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface CriterionProps {
  label: string;
  met: boolean | null;
  detail?: string;
}

function CriterionRow({ label, met, detail }: CriterionProps) {
  return (
    <div className="flex items-center gap-4 py-4 border-b border-slate-50 last:border-0 group/row">
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all group-hover/row:scale-110",
        met === true ? "bg-emerald-50 text-emerald-600 shadow-emerald-100/50" :
        met === false ? "bg-rose-50 text-rose-600 shadow-rose-100/50" :
        "bg-amber-50 text-amber-600 shadow-amber-100/50 shadow-sm"
      )}>
        {met === true ? (
          <CheckCircle2 className="h-5 w-5" />
        ) : met === false ? (
          <XCircle className="h-5 w-5" />
        ) : (
          <MinusCircle className="h-5 w-5" />
        )}
      </div>
      <div className="flex-1 space-y-0.5">
        <p className="text-[11px] font-black text-slate-950 uppercase tracking-tight">{label}</p>
        {detail && <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none italic">{detail}</p>}
      </div>
    </div>
  );
}

export function MentalHealthSealTab() {
  const { data: sealData } = useQuery({
    queryKey: ["mental-health-seal"],
    queryFn: async () => {
      const { data } = await supabase
        .from("mental_health_seal_criteria")
        .select("*, schools(name)")
        .eq("academic_year", 2026)
        .order("seal_score", { ascending: false });
      return data || [];
    },
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="p-10 rounded-[3rem] bg-indigo-600 text-white relative overflow-hidden group shadow-xl shadow-indigo-100 flex flex-col md:flex-row items-center gap-8 border border-indigo-500/20">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 via-transparent to-transparent pointer-events-none" />
        <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-indigo-600 shadow-xl shrink-0 relative z-10 group-hover:rotate-12 transition-transform duration-500">
          <Award className="h-10 w-10 animate-pulse" />
        </div>
        <div className="space-y-3 relative z-10 flex-1 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
            <Badge className="bg-indigo-500/20 text-white border-white/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
              Certificação Federal
            </Badge>
            <span className="h-1 w-1 rounded-full bg-white/40" />
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-white/60">Lei PL 4057/23</span>
          </div>
          <h3 className="text-2xl font-black tracking-tighter uppercase leading-none">Selo Instituição Amiga da Saúde Mental</h3>
          <p className="text-xs text-indigo-100/70 font-medium max-w-3xl leading-relaxed italic">
            Monitoramento de critérios técnicos para validade trienal. Avaliação de cobertura assistencial, protocolos RAPS/CAPS, combate ao bullying e capacitação contínua do corpo docente.
          </p>
        </div>
        <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.05] group-hover:rotate-45 transition-transform duration-1000" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {sealData?.map((seal: any) => (
          <Card key={seal.id} className={cn("border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-4 group hover:bg-white transition-all overflow-hidden relative border border-primary/5",
            seal.seal_eligible && "ring-2 ring-emerald-500/20 shadow-emerald-100")}>
            <CardHeader className="pb-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-xl font-black text-slate-950 tracking-tighter uppercase">{seal.schools?.name || "Escola"}</CardTitle>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none italic">Avaliação Ciclo 2026</p>
                </div>
                {seal.seal_eligible ? (
                  <Badge className="bg-emerald-600 text-white rounded-xl px-5 h-10 text-[9px] font-black uppercase tracking-[0.2em] border-none shadow-lg shadow-emerald-100 gap-2">
                    <Shield className="h-4 w-4" /> Elegível
                  </Badge>
                ) : (
                  <Badge variant="outline" className="rounded-xl px-5 h-10 text-[9px] font-black uppercase tracking-[0.2em] border-rose-100 text-rose-500 bg-rose-50/50 gap-2">
                    <Info className="h-4 w-4" /> Em Auditoria
                  </Badge>
                )}
              </div>
              <div className="mt-8 space-y-3">
                <div className="flex items-center justify-between">
                   <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Score de Conformidade</span>
                   <span className="text-lg font-black text-slate-950 tracking-tighter leading-none">{Number(seal.seal_score).toFixed(0)}%</span>
                </div>
                <div className="h-3 w-full bg-slate-50 rounded-full overflow-hidden shadow-inner border border-slate-100">
                   <div className={cn("h-full transition-all duration-1000", Number(seal.seal_score) >= 80 ? "bg-emerald-500" : "bg-indigo-500")} style={{ width: `${seal.seal_score}%` }} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-1 bg-white/30 rounded-[2rem] p-6 border border-slate-50">
              <CriterionRow label="Corpo Técnico (Psicólogo)" met={seal.has_psychologist} detail={`Relação Profissional/Aluno 1:${seal.psychologist_ratio || "—"}`} />
              <CriterionRow label="Assistência Social Escolar" met={seal.has_social_worker} />
              <CriterionRow label="Parceria PSE Integrada" met={seal.has_pse_partnership} />
              <CriterionRow label="Protocolo RAPS/CAPS" met={seal.has_raps_protocol} />
              <CriterionRow label={`Cobertura de Triagem (${Number(seal.screening_coverage_pct).toFixed(0)}%)`} met={Number(seal.screening_coverage_pct) >= 80} detail="Meta Municipal: ≥ 80%" />
              <CriterionRow label={`Resolução de Casos (${Number(seal.referral_resolution_pct).toFixed(0)}%)`} met={Number(seal.referral_resolution_pct) >= 60} detail="Meta Municipal: ≥ 60%" />
              <CriterionRow label="Programa Antibullying Ativo" met={seal.anti_bullying_program} />
              <CriterionRow label={`Capacitação Docente (${seal.teacher_training_hours}h)`} met={seal.teacher_training_hours >= 20} detail="Carga Horária Mínima: 20h" />
            </CardContent>
          </Card>
        ))}
      </div>

      {(!sealData || sealData.length === 0) && (
        <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[3rem] p-20 flex flex-col items-center justify-center text-center group hover:bg-white transition-all border border-primary/5">
          <div className="w-20 h-20 rounded-[1.5rem] bg-slate-50 flex items-center justify-center text-slate-300 mb-6 group-hover:scale-110 transition-transform">
             <MinusCircle className="h-10 w-10" />
          </div>
          <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] italic">Nenhuma avaliação do selo registrada para 2026.</p>
        </Card>
      )}
    </div>
  );
}
