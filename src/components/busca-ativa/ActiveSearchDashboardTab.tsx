import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

import { Activity, Target, TrendingUp, Building2, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

const URGENCY_COLORS: Record<string, string> = { 
  Crítico: "#e11d48", // rose-600
  Alto: "#f97316",    // orange-500
  Médio: "#4f46e5",   // indigo-600
  Baixo: "#10b981"    // emerald-500
};

interface Props {
  urgencyDistribution: { name: string; value: number }[];
  monthlyTrend: { month: string; abertos: number; resolvidos: number }[];
  casesBySchool: { name: string; open: number; resolved: number }[];
  actionTypeDistribution: { name: string; value: number }[];
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/90 backdrop-blur-md border border-primary/5 p-4 rounded-2xl shadow-premium animate-in fade-in zoom-in-95 duration-200">
        <p className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest mb-2">{label}</p>
        <div className="space-y-1.5">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.fill || entry.color }} />
                <span className="text-[10px] font-bold text-indigo-950 uppercase">{entry.name}</span>
              </div>
              <span className="text-xs font-black text-indigo-600">{entry.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function ActiveSearchDashboardTab({ urgencyDistribution, monthlyTrend, casesBySchool, actionTypeDistribution, riskAnalysis = [] }: Props & { riskAnalysis?: any[] }) {
  return (
    <div className="space-y-10">
      {/* Predictive Radar Section */}
      <Card className="border-none shadow-premium bg-white/70 backdrop-blur-3xl rounded-[3rem] p-10 group hover:bg-white transition-all overflow-hidden relative border border-indigo-500/10">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-primary/5 to-transparent pointer-events-none" />
        
        <CardHeader className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-indigo-50/50 mb-8">
          <div className="space-y-2 text-center md:text-left">
            <Badge className="bg-indigo-600 text-white border-none rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] shadow-lg shadow-indigo-100">
               Agente de Alerta Precoce
            </Badge>
            <CardTitle className="text-3xl font-black text-slate-950 tracking-tighter uppercase leading-none">
              Radar Preditivo de <span className="text-indigo-600">Evasão Escolar</span>
            </CardTitle>
            <CardDescription className="text-sm font-medium text-slate-500 italic max-w-2xl">
              Algoritmo de IA analisa frequência e desempenho para antecipar abandonos em até 90 dias.
            </CardDescription>
          </div>
          <div className="w-20 h-20 rounded-[2rem] bg-indigo-50 flex items-center justify-center text-indigo-600 shadow-sm shrink-0 group-hover:scale-110 transition-transform duration-700">
             <TrendingUp className="h-10 w-10 animate-pulse" />
          </div>
        </CardHeader>

        <CardContent>
          {riskAnalysis.length === 0 ? (
            <div className="text-center py-20 bg-slate-50/50 rounded-[2rem] border border-dashed border-slate-200">
               <Activity className="h-12 w-12 text-slate-200 mx-auto mb-4" />
               <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Execute a "IA PREVENTIVA" para gerar o radar preditivo</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
               {/* High Risk List */}
               <div className="lg:col-span-4 space-y-4">
                  <h4 className="text-[10px] font-black text-rose-600 uppercase tracking-[0.3em] flex items-center gap-2 mb-6">
                    <Activity className="h-4 w-4" /> Alvos de Prioridade Crítica
                  </h4>
                  {riskAnalysis.filter(r => r.risk_level === 'CRÍTICO' || r.risk_level === 'ALTO').slice(0, 5).map((risk, idx) => (
                    <div key={idx} className="p-5 bg-white border border-rose-100 rounded-2xl shadow-sm hover:shadow-md transition-all flex items-center justify-between group/risk">
                       <div className="flex items-center gap-4">
                          <div className={cn("w-3 h-3 rounded-full animate-ping", risk.risk_level === 'CRÍTICO' ? 'bg-rose-500' : 'bg-orange-500')} />
                          <div>
                             <p className="text-xs font-black text-slate-900 uppercase leading-none mb-1">{risk.students?.full_name}</p>
                             <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">{risk.students?.schools?.name}</p>
                          </div>
                       </div>
                       <Badge variant="outline" className={cn("text-[9px] font-black", risk.risk_level === 'CRÍTICO' ? 'border-rose-200 text-rose-600 bg-rose-50' : 'border-orange-200 text-orange-600 bg-orange-50')}>
                          {risk.risk_score}% Risco
                       </Badge>
                    </div>
                  ))}
               </div>

               {/* Risk Insight Chart / Heatmap Area */}
               <div className="lg:col-span-8 bg-indigo-950/5 p-8 rounded-[2.5rem] border border-indigo-500/5">
                  <div className="flex items-center justify-between mb-8">
                     <h4 className="text-[10px] font-black text-indigo-950 uppercase tracking-[0.3em]">Correlação Frequência x Risco</h4>
                     <Badge className="bg-indigo-600/10 text-indigo-600 border-none text-[8px] font-black uppercase">Visão de Rede</Badge>
                  </div>
                  
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={[
                            { name: 'Crítico', value: riskAnalysis.filter(r => r.risk_level === 'CRÍTICO').length },
                            { name: 'Alto', value: riskAnalysis.filter(r => r.risk_level === 'ALTO').length },
                            { name: 'Médio', value: riskAnalysis.filter(r => r.risk_level === 'MÉDIO').length },
                            { name: 'Baixo', value: riskAnalysis.filter(r => r.risk_level === 'BAIXO').length },
                          ].filter(v => v.value > 0)} 
                          dataKey="value" 
                          innerRadius={60} 
                          outerRadius={100}
                          paddingAngle={8}
                          stroke="none"
                        >
                          <Cell fill="#e11d48" />
                          <Cell fill="#f97316" />
                          <Cell fill="#4f46e5" />
                          <Cell fill="#10b981" />
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-8 p-6 bg-white/80 rounded-2xl border border-indigo-50">
                     <p className="text-[10px] font-black text-indigo-900/60 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <Activity className="h-4 w-4" /> Insight da Inteligência
                     </p>
                     <p className="text-xs text-slate-600 font-bold leading-relaxed italic">
                        {riskAnalysis[0]?.ai_insight || "Aguardando dados para diagnóstico preditivo."}
                     </p>
                  </div>
               </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-4 group hover:bg-white transition-all overflow-hidden relative">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="space-y-1">
            <CardTitle className="text-lg font-black text-indigo-950 tracking-tighter uppercase whitespace-nowrap">Status de Urgência</CardTitle>
            <CardDescription className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none">Distribuição de Casos Abertos</CardDescription>
          </div>
          <Target className="h-6 w-6 text-indigo-600/20 group-hover:rotate-12 transition-transform" />
        </CardHeader>
        <CardContent>
          {urgencyDistribution.length === 0 ? (
            <div className="h-[280px] flex flex-col items-center justify-center gap-3">
               <Activity className="h-10 w-10 text-indigo-900/10" />
               <p className="text-[10px] font-black text-indigo-900/30 uppercase tracking-widest italic">Nenhum protocolo ativo na rede</p>
            </div>
          ) : (
            <div className="relative h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <defs>
                    {urgencyDistribution.map((entry) => (
                      <linearGradient key={`grad-${entry.name}`} id={`grad-${entry.name}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={URGENCY_COLORS[entry.name]} stopOpacity={0.8}/>
                        <stop offset="100%" stopColor={URGENCY_COLORS[entry.name]} stopOpacity={1}/>
                      </linearGradient>
                    ))}
                  </defs>
                  <Pie 
                    data={urgencyDistribution} 
                    dataKey="value" 
                    nameKey="name" 
                    cx="50%" 
                    cy="50%" 
                    innerRadius={60}
                    outerRadius={90} 
                    stroke="none"
                    paddingAngle={5}
                  >
                    {urgencyDistribution.map((entry) => (
                      <Cell key={entry.name} fill={`url(#grad-${entry.name})`} className="outline-none hover:opacity-80 transition-opacity cursor-pointer" />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend 
                    verticalAlign="bottom" 
                    align="center"
                    iconType="circle"
                    formatter={(value) => <span className="text-[9px] font-black text-indigo-900/60 uppercase tracking-widest">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                 <p className="text-3xl font-black text-indigo-950 tracking-tighter leading-none">
                   {urgencyDistribution.reduce((acc, curr) => acc + curr.value, 0)}
                 </p>
                 <p className="text-[8px] font-black text-indigo-600/40 uppercase tracking-[0.2em] mt-1">Total</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-4 group hover:bg-white transition-all overflow-hidden relative">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="space-y-1">
            <CardTitle className="text-lg font-black text-indigo-950 tracking-tighter uppercase whitespace-nowrap">Fluxo Temporal</CardTitle>
            <CardDescription className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none">Evolução Mensal (6 Meses)</CardDescription>
          </div>
          <TrendingUp className="h-6 w-6 text-indigo-600/20 group-hover:rotate-12 transition-transform" />
        </CardHeader>
        <CardContent>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <defs>
                   <linearGradient id="colorAbertos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e11d48" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#e11d48" stopOpacity={0.2}/>
                   </linearGradient>
                   <linearGradient id="colorResolvidos" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.2}/>
                   </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(79, 70, 229, 0.05)" />
                <XAxis 
                  dataKey="month" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.4)" }} 
                />
                <YAxis 
                  allowDecimals={false} 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.4)" }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend 
                   verticalAlign="bottom" 
                   align="left"
                   iconType="circle"
                   formatter={(value) => <span className="text-[9px] font-black text-indigo-900/60 uppercase tracking-widest">{value}</span>}
                />
                <Bar dataKey="abertos" name="Abertos" fill="url(#colorAbertos)" radius={[6, 6, 0, 0]} barSize={24} />
                <Bar dataKey="resolvidos" name="Resolvidos" fill="url(#colorResolvidos)" radius={[6, 6, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-4 group hover:bg-white transition-all overflow-hidden relative">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="space-y-1">
            <CardTitle className="text-lg font-black text-indigo-950 tracking-tighter uppercase whitespace-nowrap">Capilaridade da Rede</CardTitle>
            <CardDescription className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none">Casos por Unidade Escolar</CardDescription>
          </div>
          <Building2 className="h-6 w-6 text-indigo-600/20 group-hover:rotate-12 transition-transform" />
        </CardHeader>
        <CardContent>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={casesBySchool} layout="vertical" margin={{ left: 100, right: 30, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(79, 70, 229, 0.05)" />
                <XAxis 
                  type="number" 
                  allowDecimals={false} 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.4)" }} 
                />
                <YAxis 
                  type="category" 
                  dataKey="name" 
                  width={90} 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.6)" }} 
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="open" name="Abertos" fill="url(#colorAbertos)" radius={[0, 6, 6, 0]} barSize={12} />
                <Bar dataKey="resolved" name="Resolvidos" fill="url(#colorResolvidos)" radius={[0, 6, 6, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-4 group hover:bg-white transition-all overflow-hidden relative">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="space-y-1">
            <CardTitle className="text-lg font-black text-indigo-950 tracking-tighter uppercase whitespace-nowrap">Ações de Enfrentamento</CardTitle>
            <CardDescription className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none">Natureza das Intervenções</CardDescription>
          </div>
          <BarChart3 className="h-6 w-6 text-indigo-600/20 group-hover:rotate-12 transition-transform" />
        </CardHeader>
        <CardContent>
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={actionTypeDistribution} layout="vertical" margin={{ left: 100, right: 30, top: 0, bottom: 0 }}>
                <defs>
                   <linearGradient id="colorAcoes" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.2}/>
                   </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(79, 70, 229, 0.05)" />
                <XAxis 
                  type="number" 
                  allowDecimals={false} 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.4)" }} 
                />
                <YAxis 
                  type="category" 
                  dataKey="name" 
                  width={90} 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fontWeight: 900, fill: "rgba(79, 70, 229, 0.6)" }} 
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" name="Intervenções" fill="url(#colorAcoes)" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
  );
}
