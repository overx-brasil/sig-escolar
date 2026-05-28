import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, DollarSign, Clock, TrendingUp, ShieldCheck, Zap, Gavel, ArrowUpRight } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { ContractGovernanceWidget } from "./ContractGovernanceWidget";
import { cn } from "@/lib/utils";

const MODALITY_LABELS: Record<string, string> = {
  pregao_eletronico: "Pregão Eletrônico",
  pregao_presencial: "Pregão Presencial",
  concorrencia: "Concorrência",
  tomada_precos: "Tomada de Preços",
  dispensa: "Dispensa",
  inexigibilidade: "Inexigibilidade",
  adesao_ata: "Adesão a Ata",
};

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(210, 40%, 60%)",
  "hsl(280, 40%, 60%)",
];

const formatCurrency = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function ContractsDashboardTab() {
  const { data: contracts, isLoading: loadingContracts } = useQuery({
    queryKey: ["contracts_dashboard"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contracts")
        .select("*")
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const { data: biddings, isLoading: loadingBiddings } = useQuery({
    queryKey: ["bidding_dashboard"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bidding_processes")
        .select("*")
        .limit(500);
      if (error) throw error;
      return data;
    },
  });

  const isLoading = loadingContracts || loadingBiddings;

  if (isLoading) {
    return (
      <div className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const now = Date.now();
  const activeContracts = (contracts ?? []).filter((c) => c.status === "vigente");
  const totalValue = activeContracts.reduce((s, c) => s + Number(c.total_value || 0), 0);
  const avgValue = activeContracts.length > 0 ? totalValue / activeContracts.length : 0;

  const expiring30 = activeContracts.filter((c) => {
    const days = Math.ceil((new Date(c.end_date).getTime() - now) / 86400000);
    return days > 0 && days <= 30;
  });
  const expiring60 = activeContracts.filter((c) => {
    const days = Math.ceil((new Date(c.end_date).getTime() - now) / 86400000);
    return days > 30 && days <= 60;
  });

  // Modality distribution (from bidding processes)
  const modalityCount: Record<string, number> = {};
  (biddings ?? []).forEach((b) => {
    const key = b.modality || "outros";
    modalityCount[key] = (modalityCount[key] || 0) + 1;
  });
  const modalityData = Object.entries(modalityCount).map(([key, value]) => ({
    name: MODALITY_LABELS[key] || key,
    value,
  }));

  // Monthly contracted values (last 12 months)
  const monthlyData: { month: string; valor: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
    const m = d.getMonth();
    const y = d.getFullYear();
    const monthValue = (contracts ?? [])
      .filter((c) => {
        const sd = new Date(c.start_date);
        return sd.getMonth() === m && sd.getFullYear() === y;
      })
      .reduce((s, c) => s + Number(c.total_value || 0), 0);
    monthlyData.push({ month: label, valor: monthValue });
  }

  // Compliance overview
  const complianceItems = activeContracts.map((c) => {
    let score = 0;
    let total = 4;
    if (c.fiscal_name) score++;
    if (c.published_pncp) score++;
    if (c.guarantee_type) score++;
    if (c.supplier_cnpj) score++;
    return score / total;
  });
  const avgCompliance = complianceItems.length > 0
    ? Math.round((complianceItems.reduce((a, b) => a + b, 0) / complianceItems.length) * 100)
    : 0;

  return (
    <div className="space-y-8 mt-6 animate-in fade-in duration-700">
      <ContractGovernanceWidget />

      {/* KPIs Modernized */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard 
          icon={FileText} 
          label="Contratos Vigentes" 
          value={activeContracts.length} 
          color="text-indigo-600" 
          bg="bg-indigo-50" 
        />
        <MetricCard 
          icon={DollarSign} 
          label="Valor Total Contratado" 
          value={formatCurrency(totalValue)} 
          color="text-emerald-600" 
          bg="bg-emerald-50" 
        />
        <MetricCard 
          icon={TrendingUp} 
          label="Ticket Médio" 
          value={formatCurrency(avgValue)} 
          color="text-blue-600" 
          bg="bg-blue-50" 
        />
        <MetricCard 
          icon={Clock} 
          label="Vencendo em 60 dias" 
          value={expiring30.length + expiring60.length} 
          color="text-amber-600" 
          bg="bg-amber-50" 
          badge={expiring30.length > 0 ? `${expiring30.length} CRÍTICOS` : undefined}
        />
      </div>

      {/* Charts Lucid Art */}
      <div className="grid gap-8 lg:grid-cols-2">
        <Card className="rounded-[2.5rem] border-none bg-white shadow-premium overflow-hidden">
          <CardHeader className="p-8 border-b border-primary/5 bg-primary/[0.01]">
            <CardTitle className="text-sm font-black uppercase tracking-widest text-indigo-950 flex items-center gap-2">
               <Zap className="h-4 w-4 text-indigo-500" /> Matriz de Modalidades
            </CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            {modalityData.length === 0 ? (
              <div className="py-24 text-center space-y-4 opacity-20">
                 <Gavel className="h-12 w-12 mx-auto" />
                 <p className="text-xs font-black uppercase tracking-widest">Sem dados de licitações</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie data={modalityData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5}>
                    {modalityData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', fontSize: '10px', fontWeight: '900', textTransform: 'uppercase' }} />
                  <Legend wrapperStyle={{ fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.1em', paddingTop: '20px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-[2.5rem] border-none bg-white shadow-premium overflow-hidden">
          <CardHeader className="p-8 border-b border-primary/5 bg-primary/[0.01]">
            <CardTitle className="text-sm font-black uppercase tracking-widest text-indigo-950 flex items-center gap-2">
               <TrendingUp className="h-4 w-4 text-emerald-500" /> Fluxo de Contratação (12m)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.03)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#64748b' }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} dx={-10} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', fontSize: '10px', fontWeight: '900' }} />
                <Bar dataKey="valor" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Compliance Lucid Art */}
      <Card className="rounded-[3rem] border-none bg-slate-950 text-white p-10 relative overflow-hidden group shadow-2xl">
         <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-transparent pointer-events-none" />
         <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
            <div className="relative h-32 w-32 shrink-0">
              <svg viewBox="0 0 36 36" className="h-32 w-32 -rotate-90">
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="hsl(var(--primary))" strokeWidth="3" strokeDasharray={`${avgCompliance}, 100`} strokeLinecap="round" className="animate-in fade-in duration-1000" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                 <span className="text-3xl font-black tracking-tighter">{avgCompliance}%</span>
                 <span className="text-[8px] font-black uppercase tracking-widest opacity-40">Score LGL</span>
              </div>
            </div>
            
            <div className="space-y-4 text-center md:text-left flex-1">
               <div className="flex items-center justify-center md:justify-start gap-3">
                  <ShieldCheck className="h-6 w-6 text-primary" />
                  <h3 className="text-xl font-black uppercase tracking-tighter">Conformidade Lei 14.133/2021</h3>
               </div>
               <p className="text-sm text-white/50 font-medium italic max-w-2xl leading-relaxed">
                 O Índice de Governança Licitatória (IGL) analisa automaticamente a designação de fiscais, a integração com o PNCP e a validade das garantias contratuais.
               </p>
               <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                  <Badge className="bg-white/10 text-white border-none px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-widest">{activeContracts.length} Contratos Auditados</Badge>
                  <Button variant="link" className="text-primary hover:text-white transition-colors text-[10px] font-black uppercase tracking-widest gap-2">
                     Ver Relatório Completo <ArrowUpRight className="h-3 w-3" />
                  </Button>
               </div>
            </div>
         </div>
         <Zap className="absolute -right-12 -bottom-12 h-64 w-64 text-white/[0.02] group-hover:rotate-12 transition-transform duration-1000" />
      </Card>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value, color, bg, badge }: any) {
  return (
    <Card className="rounded-[2.5rem] border-none bg-white shadow-premium overflow-hidden group hover:scale-[1.02] transition-all">
      <CardContent className="p-8">
        <div className="flex items-start justify-between">
          <div className="space-y-3">
             <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm border border-primary/5", bg)}>
                <Icon className={cn("h-6 w-6", color)} />
             </div>
             <div>
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-1">{label}</p>
                <h4 className="text-2xl font-black text-slate-950 tracking-tighter leading-none">{value}</h4>
             </div>
             {badge && (
               <Badge className="bg-rose-500 text-white border-none px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest mt-2">{badge}</Badge>
             )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
