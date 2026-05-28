import React, { useState, useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, Zap, Calculator, ArrowRight,
  ShieldCheck, BrainCircuit, Lightbulb
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const IdebImpactSimulator = () => {
  // IDEB = (Average SAEB Score) * (Average Pass Rate)
  // Usually, SAEB score is normalized to a 0-10 scale.
  // Pass rate is 0.0 to 1.0.
  
  const [saebScore, setSaebScore] = useState(5.2);
  const [passRate, setPassRate] = useState(0.85); // 85%
  const targetGoal = 5.8;

  const projectedIdeb = useMemo(() => {
    return Number((saebScore * passRate).toFixed(2));
  }, [saebScore, passRate]);

  const diff = projectedIdeb - targetGoal;
  const isAtingindo = diff >= 0;

  const getRecommendation = () => {
    if (passRate < 0.8) return "Foco Crítico: Combate à Evasão e Reprovação. O baixo rendimento escolar está derrubando o seu IDEB.";
    if (saebScore < 5.0) return "Foco Crítico: Proficiência Pedagógica. Melhore o desempenho em Português e Matemática via simulados.";
    if (diff < 0) return "Ação Necessária: Ajuste fino em ambos os indicadores para atingir a meta 2026.";
    return "Status: Meta Atingida. Mantenha o monitoramento para garantir a estabilidade do índice.";
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="grid lg:grid-cols-12 gap-8">
        
        {/* Simulator Controls */}
        <Card className="lg:col-span-7 rounded-[3rem] border-none bg-white shadow-premium overflow-hidden">
          <CardHeader className="p-10 border-b border-primary/5 bg-primary/[0.02]">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-950 text-white flex items-center justify-center shadow-lg">
                <Calculator className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-xl font-black text-slate-950 uppercase tracking-tighter">Simulador de Impacto IDEB</CardTitle>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Ajuste os parâmetros para prever o resultado oficial</p>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="p-10 space-y-12">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h4 className="text-sm font-black text-slate-950 uppercase tracking-tight flex items-center gap-2">
                    <BrainCircuit className="h-4 w-4 text-primary" /> Proficiência SAEB (Média)
                  </h4>
                  <p className="text-[10px] text-muted-foreground font-medium italic">Nota padronizada de 0 a 10</p>
                </div>
                <span className="text-3xl font-black text-primary tracking-tighter">{saebScore.toFixed(1)}</span>
              </div>
              <Slider 
                value={[saebScore]} 
                min={0} max={10} step={0.1} 
                onValueChange={(v) => setSaebScore(v[0])}
                className="py-4"
              />
              <div className="flex justify-between text-[8px] font-black uppercase text-muted-foreground/40 tracking-widest">
                <span>0.0</span>
                <span>5.0 (Média Nac.)</span>
                <span>10.0</span>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h4 className="text-sm font-black text-slate-950 uppercase tracking-tight flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-emerald-500" /> Taxa de Aprovação (Rendimento)
                  </h4>
                  <p className="text-[10px] text-muted-foreground font-medium italic">Percentual de alunos aprovados (0% a 100%)</p>
                </div>
                <span className="text-3xl font-black text-emerald-600 tracking-tighter">{(passRate * 100).toFixed(0)}%</span>
              </div>
              <Slider 
                value={[passRate * 100]} 
                min={0} max={100} step={1} 
                onValueChange={(v) => setPassRate(v[0] / 100)}
                className="py-4"
              />
              <div className="flex justify-between text-[8px] font-black uppercase text-muted-foreground/40 tracking-widest">
                <span>0%</span>
                <span>80% (Mínimo Ideal)</span>
                <span>100%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Real-time Result */}
        <div className="lg:col-span-5 space-y-6">
          <Card className={cn(
            "rounded-[3rem] border-none p-10 relative overflow-hidden transition-all duration-500 shadow-2xl",
            isAtingindo ? "bg-emerald-600 text-white" : "bg-slate-950 text-white"
          )}>
            <div className="relative z-10 space-y-8 text-center">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">Projeção de Resultado IDEB</span>
              
              <div className="space-y-2">
                <div className="text-8xl font-black tracking-tighter animate-in zoom-in duration-500">
                  {projectedIdeb.toFixed(2)}
                </div>
                <div className="flex items-center justify-center gap-3">
                   <Badge className={cn(
                     "border-none rounded-full px-4 py-1 text-[10px] font-black uppercase tracking-widest",
                     isAtingindo ? "bg-white text-emerald-600" : "bg-rose-500 text-white"
                   )}>
                     {isAtingindo ? "Meta Atingida" : "Abaixo da Meta"}
                   </Badge>
                   <span className="text-xs font-bold opacity-40 italic">Meta: {targetGoal}</span>
                </div>
              </div>

              <div className="pt-8 border-t border-white/10 flex items-center justify-around">
                <div className="text-center">
                  <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-1">Variação</p>
                  <div className="flex items-center gap-1 font-black text-sm">
                    {diff >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3 text-rose-400" />}
                    <span className={cn(diff < 0 && "text-rose-400")}>{diff > 0 ? "+" : ""}{diff.toFixed(2)}</span>
                  </div>
                </div>
                <div className="w-px h-10 bg-white/10" />
                <div className="text-center">
                   <p className="text-[8px] font-black uppercase tracking-widest opacity-40 mb-1">Eficiência</p>
                   <p className="font-black text-sm">{(passRate * 10).toFixed(1)} <span className="text-[10px] opacity-40">/10</span></p>
                </div>
              </div>
            </div>
            
            <Zap className="absolute -right-10 -bottom-10 h-64 w-64 text-white/[0.03] animate-pulse" />
          </Card>

          <Card className="rounded-[3rem] border-none bg-white shadow-premium p-10 relative overflow-hidden group">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-primary/5 text-primary flex items-center justify-center">
                <Lightbulb className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-black text-slate-950 uppercase tracking-tighter">Insights Estratégicos</h4>
            </div>
            <p className="text-xs font-medium text-slate-500 leading-relaxed italic border-l-2 border-primary/20 pl-4 mb-8">
              "{getRecommendation()}"
            </p>
            <Button className="w-full h-12 bg-slate-950 hover:bg-slate-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl transition-all active:scale-95">
               Gerar Plano de Ação AI <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Card>

          <div className="p-8 rounded-[2.5rem] bg-indigo-500/5 border border-indigo-500/10 flex items-center gap-4">
             <ShieldCheck className="h-6 w-6 text-indigo-600 shrink-0" />
             <p className="text-[9px] font-black text-indigo-950 uppercase tracking-widest leading-relaxed">
               Cálculo baseado na metodologia oficial do INEP. Resultados simulados para fins de planejamento estratégico municipal.
             </p>
          </div>
        </div>

      </div>
    </div>
  );
};
