import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, CheckCircle, Clock, ArrowRightLeft, XCircle, GraduationCap } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const STATUS_COLORS: Record<string, string> = {
  inscrito: "#6B7B8D",
  contemplado: "#27AE60",
  lista_espera: "#F39C12",
  remanejado: "#3498DB",
  desistente: "#E74C3C",
  matriculado: "#1B4F72",
  cancelado: "#95A5A6",
};

interface LotteryDashboardTabProps {
  configId?: string;
}

export default function LotteryDashboardTab({ configId }: LotteryDashboardTabProps) {
  const { data: config } = useQuery({
    queryKey: ["lottery-config-dash", configId],
    enabled: !!configId,
    queryFn: async () => {
      const { data } = await supabase.from("enrollment_lottery_configs").select("*").eq("id", configId!).maybeSingle();
      return data;
    },
  });

  const { data: entries } = useQuery({
    queryKey: ["lottery-entries-dash", configId],
    enabled: !!configId,
    queryFn: async () => {
      const { data } = await supabase.from("enrollment_lottery_entries").select("*").eq("lottery_config_id", configId!);
      return data || [];
    },
  });

  const { data: log } = useQuery({
    queryKey: ["lottery-log", configId],
    enabled: !!configId,
    queryFn: async () => {
      const { data } = await supabase.from("enrollment_lottery_log").select("*").eq("lottery_config_id", configId!).order("performed_at");
      return data || [];
    },
  });

  const total = entries?.length || 0;
  const byStatus = (s: string) => entries?.filter((e: any) => e.result_status === s).length || 0;

  const pieData = ["inscrito", "contemplado", "lista_espera", "remanejado", "desistente", "matriculado"]
    .map(s => ({ name: s.replace(/_/g, " "), value: byStatus(s) }))
    .filter(d => d.value > 0);

  // Criteria breakdown
  const criteriaData = [
    { name: "PcD", value: entries?.filter((e: any) => e.is_pcd).length || 0 },
    { name: "TEA", value: entries?.filter((e: any) => e.is_tea).length || 0 },
    { name: "Repetente", value: entries?.filter((e: any) => e.is_repeater).length || 0 },
    { name: "Irmão", value: entries?.filter((e: any) => e.has_sibling_at_school).length || 0 },
    { name: "Bolsa Família", value: entries?.filter((e: any) => e.is_bolsa_familia).length || 0 },
    { name: "Rede Pública", value: entries?.filter((e: any) => e.is_from_public_network).length || 0 },
    { name: "Violência", value: entries?.filter((e: any) => e.is_violence_dependent).length || 0 },
    { name: "Acolhimento", value: entries?.filter((e: any) => e.is_in_shelter).length || 0 },
  ].filter(d => d.value > 0);

  const statusSteps = [
    { status: "configurando", label: "Configuração", icon: "⚙️" },
    { status: "inscricoes_abertas", label: "Inscrições Abertas", icon: "📝" },
    { status: "inscricoes_encerradas", label: "Inscrições Encerradas", icon: "🔒" },
    { status: "sorteio_realizado", label: "Sorteio Realizado", icon: "🎲" },
    { status: "remanejamento", label: "Remanejamento", icon: "🗺️" },
    { status: "concluido", label: "Concluído", icon: "✅" },
  ];

  const currentStepIdx = statusSteps.findIndex(s => s.status === config?.status);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700 pb-12">
      {/* Lúcid Art KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          { label: "Inscritos", value: total, icon: Users, color: "text-slate-700", bg: "bg-slate-50", glow: "shadow-slate-200" },
          { label: "Contemplados", value: byStatus("contemplado"), icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50", glow: "shadow-emerald-200" },
          { label: "Lista Espera", value: byStatus("lista_espera"), icon: Clock, color: "text-amber-600", bg: "bg-amber-50", glow: "shadow-amber-200" },
          { label: "Remanejados", value: byStatus("remanejado"), icon: ArrowRightLeft, color: "text-blue-600", bg: "bg-blue-50", glow: "shadow-blue-200" },
          { label: "Desistentes", value: byStatus("desistente"), icon: XCircle, color: "text-rose-600", bg: "bg-rose-50", glow: "shadow-rose-200" },
          { label: "Matriculados", value: byStatus("matriculado"), icon: GraduationCap, color: "text-indigo-600", bg: "bg-indigo-50", glow: "shadow-indigo-200" },
        ].map((kpi, idx) => (
          <div key={kpi.label} className={`relative overflow-hidden rounded-[2rem] border border-white/50 bg-white/60 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center transition-all duration-500 hover:-translate-y-1 hover:shadow-xl ${kpi.glow}`}>
            <div className={`w-12 h-12 rounded-2xl ${kpi.bg} flex items-center justify-center mb-3 shadow-inner`}>
              <kpi.icon className={`h-6 w-6 ${kpi.color}`} />
            </div>
            <p className={`text-4xl font-black tracking-tighter ${kpi.color}`}>{kpi.value}</p>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mt-1">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Lúcid Art Timeline */}
      <div className="relative overflow-hidden rounded-[3rem] bg-white/70 backdrop-blur-xl border border-primary/5 p-8 shadow-premium">
        <h3 className="text-sm font-black uppercase tracking-widest text-indigo-950 mb-8 flex items-center gap-2">
          <Badge className="bg-primary/10 text-primary border-none px-2 py-0">TELEMETRIA</Badge> Progresso do Processo
        </h3>
        <div className="relative flex items-center justify-between px-4 md:px-12 w-full">
          {statusSteps.map((s, i) => (
            <div key={s.status} className="relative z-10 flex flex-col items-center flex-1 group">
              <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center text-2xl transition-all duration-500 shadow-lg 
                ${i <= currentStepIdx ? "bg-gradient-to-br from-primary to-indigo-600 text-white shadow-primary/30 scale-110" : "bg-white text-slate-300 border border-slate-100"}`}>
                <span className={i <= currentStepIdx ? "animate-pulse-slow" : "grayscale opacity-50"}>{s.icon}</span>
              </div>
              <p className={`text-[10px] font-black uppercase tracking-widest mt-4 text-center transition-colors duration-300
                ${i <= currentStepIdx ? "text-indigo-950" : "text-slate-400"}`}>
                {s.label}
              </p>
              {/* Connector Line */}
              {i < statusSteps.length - 1 && (
                <div className="hidden md:block absolute top-8 left-[50%] w-full h-[3px] -z-10 origin-left transition-all duration-1000">
                  <div className={`h-full w-full rounded-full ${i < currentStepIdx ? "bg-primary/50" : "bg-slate-100"}`} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pie chart */}
        {pieData.length > 0 && (
          <div className="rounded-[3rem] bg-white/70 backdrop-blur-xl border border-primary/5 p-8 shadow-premium">
            <h3 className="text-sm font-black uppercase tracking-widest text-indigo-950 mb-6">Distribuição por Status</h3>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} label={({ name, value }) => `${name}: ${value}`}>
                    {pieData.map((d, i) => (
                      <Cell key={i} fill={STATUS_COLORS[d.name.replace(/ /g, "_")] || "#6B7B8D"} className="drop-shadow-sm" strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 40px -10px rgba(0,0,0,0.1)', fontWeight: 'bold' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Criteria bar chart */}
        {criteriaData.length > 0 && (
          <div className="rounded-[3rem] bg-white/70 backdrop-blur-xl border border-primary/5 p-8 shadow-premium">
            <h3 className="text-sm font-black uppercase tracking-widest text-indigo-950 mb-6">Candidatos por Critério</h3>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={criteriaData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                  <XAxis type="number" axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11, fontWeight: 'bold', fill: '#475569' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 40px -10px rgba(0,0,0,0.1)', fontWeight: 'bold' }} cursor={{ fill: '#F1F5F9' }} />
                  <Bar dataKey="value" fill="url(#colorPrimary)" radius={[0, 8, 8, 0]}>
                    <defs>
                      <linearGradient id="colorPrimary" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#4F46E5" />
                        <stop offset="100%" stopColor="#818CF8" />
                      </linearGradient>
                    </defs>
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Log Lúcid Art */}
      {log && log.length > 0 && (
        <div className="rounded-[3rem] bg-gradient-to-br from-slate-900 to-indigo-950 p-8 shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 pointer-events-none" />
          <h3 className="text-sm font-black uppercase tracking-widest text-white mb-6 relative z-10 flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-400" /> Histórico de Transações do Algoritmo
          </h3>
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-4 scrollbar-hide relative z-10">
            {log.slice(-20).reverse().map((l: any, idx: number) => (
              <div key={l.id} className="flex items-center gap-4 text-sm bg-white/5 border border-white/10 rounded-2xl p-4 hover:bg-white/10 transition-colors">
                <Badge className="bg-indigo-500/20 text-indigo-300 border-none font-black text-[9px] uppercase tracking-widest px-3 py-1">
                  {l.action}
                </Badge>
                <span className="text-slate-400 font-bold text-xs font-mono tracking-wider">
                  {new Date(l.performed_at).toLocaleString("pt-BR")}
                </span>
                {l.details?.school_name && (
                  <span className="text-white/90 text-xs font-medium ml-auto bg-black/20 px-3 py-1 rounded-full truncate max-w-[200px]">
                    {l.details.school_name}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
