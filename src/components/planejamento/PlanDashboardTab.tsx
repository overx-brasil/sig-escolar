import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PieChart as PieIcon, BarChart3, TrendingUp, Sparkles, Bookmark } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { cn } from "@/lib/utils";

interface PlanDashboardTabProps {
  plans: any[];
}

const COLORS = {
  indigo: ["#4F46E5", "#818CF8", "#C7D2FE"],
  rose: ["#E11D48", "#FB7185", "#FECDD3"],
  emerald: ["#10B981", "#34D399", "#A7F3D0"],
  amber: ["#D97706", "#FBBF24", "#FEF3C7"]
};

export default function PlanDashboardTab({ plans }: PlanDashboardTabProps) {
  const approved = plans.filter((p: any) => p.status === "Aprovado");
  const drafts = plans.filter((p: any) => p.status === "Rascunho");
  const _withBncc = plans.filter((p: any) => p.bncc_skills?.length > 0);
  const _withCieb = plans.filter((p: any) => p.cieb_skill_codes?.length > 0);

  const bySubject = useMemo(() => {
    const map: Record<string, number> = {};
    plans.forEach((p: any) => { const name = p.subjects?.name || "Sem disciplina"; map[name] = (map[name] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [plans]);

  const byStatus = useMemo(() => [
    { name: "Aprovado", value: approved.length, fill: COLORS.emerald[0] },
    { name: "Rascunho", value: drafts.length, fill: COLORS.amber[0] },
    { name: "Outros", value: plans.length - approved.length - drafts.length, fill: COLORS.indigo[0] },
  ].filter(d => d.value > 0), [plans, approved, drafts]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/90 backdrop-blur-xl p-4 rounded-2xl shadow-premium border border-primary/5 min-w-[150px] animate-in fade-in zoom-in duration-300">
          <p className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest mb-1">{label || payload[0].name}</p>
          <p className="text-lg font-black text-indigo-950 uppercase tracking-tighter leading-none">{payload[0].value} <span className="text-[10px] text-indigo-600/40">Unidades</span></p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
      <div className="grid gap-6 md:grid-cols-2">
        {/* Status Distribution Glassmorphism */}
        <Card className="border-none shadow-premium rounded-[2.5rem] bg-white/40 backdrop-blur-xl overflow-hidden group hover:bg-white transition-all duration-500">
          <CardHeader className="p-8 pb-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/10 flex items-center justify-center text-indigo-600">
                <PieIcon className="h-5 w-5" />
              </div>
              <CardTitle className="text-[10px] font-black text-indigo-950 uppercase tracking-[0.2em]">Status dos Planos</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="h-[280px]">
              {byStatus.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <defs>
                      <linearGradient id="roseGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#E11D48" stopOpacity={1} />
                        <stop offset="100%" stopColor="#FB7185" stopOpacity={1} />
                      </linearGradient>
                    </defs>
                    <Pie
                      data={byStatus}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={8}
                      stroke="none"
                    >
                      {byStatus.map((e, i) => <Cell key={i} fill={e.fill} className="hover:opacity-80 transition-opacity cursor-pointer" />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-indigo-900/30 text-xs font-bold uppercase">
                  <PieIcon className="w-10 h-10 mb-2 opacity-20" />
                  Sem dados estatísticos
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-4 mt-4">
              {byStatus.map((s, i) => (
                <div key={i} className="text-center space-y-1">
                  <p className="text-[10px] font-black text-indigo-900/30 uppercase tracking-widest">{s.name}</p>
                  <p className="text-xl font-black text-indigo-950 tracking-tighter leading-none">{s.value}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Subjects Distribution Glassmorphism */}
        <Card className="border-none shadow-premium rounded-[2.5rem] bg-white/40 backdrop-blur-xl overflow-hidden group hover:bg-white transition-all duration-500">
          <CardHeader className="p-8 pb-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/10 flex items-center justify-center text-indigo-600">
                <BarChart3 className="h-5 w-5" />
              </div>
              <CardTitle className="text-[10px] font-black text-indigo-950 uppercase tracking-[0.2em]">Planos por Matéria</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="h-[280px]">
              {bySubject.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bySubject.slice(0, 8)} layout="vertical" margin={{ left: -20, right: 20 }}>
                    <defs>
                      <linearGradient id="indigoBar" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#4F46E5" stopOpacity={1} />
                        <stop offset="100%" stopColor="#818CF8" stopOpacity={1} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} strokeOpacity={0.1} />
                    <XAxis type="number" hide />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 9, fontWeight: 900, textTransform: 'uppercase', fill: '#1e1b4b', opacity: 0.4 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(79, 70, 229, 0.05)', radius: 12 }} />
                    <Bar dataKey="value" fill="url(#indigoBar)" radius={[0, 12, 12, 0]} barSize={24} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-indigo-900/30 text-xs font-bold uppercase">
                  <BarChart3 className="w-10 h-10 mb-2 opacity-20" />
                  Sem dados estatísticos
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* BNCC Coverage Intelligence Glassmorphism */}
      <Card className="border-none shadow-premium rounded-[3rem] bg-indigo-600 p-10 relative overflow-hidden group">
        <div className="relative z-10 grid lg:grid-cols-3 gap-12 items-center">
          <div className="space-y-6">
            <div className="space-y-2">
              <Badge className="bg-white/20 text-white border-none rounded-full px-4 h-6 text-[9px] font-black uppercase tracking-widest backdrop-blur-md">Uso da Base Comum</Badge>
              <h3 className="text-3xl font-black text-white tracking-tighter uppercase leading-none">Cobertura da BNCC</h3>
            </div>
            <p className="text-indigo-100/60 text-sm font-medium italic leading-relaxed">
              Acompanhe em tempo real se os professores estão incluindo as habilidades da BNCC corretas em seus planejamentos semanais.
            </p>
            <div className="flex items-center gap-6">
              <div className="space-y-1">
                <p className="text-4xl font-black text-white tracking-tighter">74%</p>
                <p className="text-[10px] font-bold text-indigo-100/40 uppercase tracking-widest">Média Global</p>
              </div>
              <div className="w-[1px] h-12 bg-white/10" />
              <div className="space-y-1">
                <p className="text-4xl font-black text-white tracking-tighter">128</p>
                <p className="text-[10px] font-bold text-indigo-100/40 uppercase tracking-widest">Habilidades</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="grid gap-4">
              {bySubject.slice(0, 5).map(subj => {
                const subPlans = plans.filter((p: any) => (p.subjects?.name || "Sem disciplina") === subj.name);
                const withSkills = subPlans.filter((p: any) => p.bncc_skills?.length > 0).length;
                const pct = subPlans.length > 0 ? Math.round((withSkills / subPlans.length) * 100) : 0;
                return (
                  <div key={subj.name} className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/5 group/row hover:bg-white/20 transition-all duration-300">
                    <div className="flex items-center justify-between gap-4 mb-2">
                      <div className="flex items-center gap-3">
                        <Bookmark className="h-4 w-4 text-white/40" />
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">{subj.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-black text-white tracking-tighter">{pct}%</span>
                        <TrendingUp className={cn("h-3.5 w-3.5", pct >= 70 ? "text-emerald-400" : "text-amber-400 rotate-180")} />
                      </div>
                    </div>
                    <Progress value={pct} className="h-2 bg-white/10" />
                    <div className="flex justify-between mt-2">
                      <p className="text-[9px] font-black text-white/30 uppercase tracking-widest">Com BNCC: {withSkills} Planos</p>
                      <p className="text-[9px] font-black text-white/30 uppercase tracking-widest">Total: {subPlans.length}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <Sparkles className="absolute -right-12 -bottom-12 h-64 w-64 text-white opacity-5 rotate-12 transition-transform duration-1000 group-hover:rotate-45" />
      </Card>
    </div>
  );
}
