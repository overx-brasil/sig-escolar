import { LayoutDashboard, TrendingUp, Users, GraduationCap, DollarSign, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import ComplianceConfrontationCard from "@/components/shared/ComplianceConfrontationCard";

export default function DashboardPrincipal() {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header Estilo Quantum Black */}
      <div className="bg-slate-950 p-8 rounded-[2rem] text-white shadow-premium relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/20 via-transparent to-emerald-600/10 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <Badge className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-3 text-[10px] font-black uppercase tracking-widest px-4">
              Visão Estratégica
            </Badge>
            <h1 className="text-3xl md:text-5xl font-black tracking-tighter flex items-center gap-3 text-white">
              <LayoutDashboard className="h-10 w-10 text-indigo-400" />
              Painel de Gestão
            </h1>
            <p className="text-slate-400 mt-2 text-sm font-medium max-w-xl italic">
              "Transformando dados em prosperidade educacional e conformidade fiscal absoluta."
            </p>
          </div>
          <div className="flex gap-3">
            <div className="bg-white/5 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex items-center gap-4">
              <div className="text-right">
                <p className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Saúde da Rede</p>
                <p className="text-2xl font-black text-emerald-400">98.2%</p>
              </div>
              <TrendingUp className="text-emerald-400 h-8 w-8" />
            </div>
          </div>
        </div>
      </div>

      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-none bg-white shadow-xl hover:shadow-2xl transition-all duration-300 group">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Alunos Ativos</p>
            <Users className="h-4 w-4 text-indigo-500 group-hover:scale-110 transition-transform" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tighter text-slate-900">12.450</div>
            <p className="text-[10px] text-emerald-600 font-bold mt-1">+1.2% vs mês anterior</p>
          </CardContent>
        </Card>

        <Card className="border-none bg-white shadow-xl hover:shadow-2xl transition-all duration-300 group">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Escolas</p>
            <GraduationCap className="h-4 w-4 text-emerald-500 group-hover:scale-110 transition-transform" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tighter text-slate-900">42</div>
            <div className="flex items-center gap-2 mt-2">
               <Progress value={100} className="h-1.5" bg-color="bg-emerald-500" />
               <span className="text-[9px] font-black text-slate-400">100% ATIVAS</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none bg-white shadow-xl hover:shadow-2xl transition-all duration-300 group">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Orçamento MDE</p>
            <DollarSign className="h-4 w-4 text-blue-500 group-hover:scale-110 transition-transform" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tighter text-slate-900">R$ 4.2M</div>
            <p className="text-[10px] text-blue-600 font-bold mt-1">26.4% aplicado</p>
          </CardContent>
        </Card>

        <Card className="border-none bg-slate-950 shadow-xl group cursor-pointer hover:bg-slate-900 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-400">Alertas JEPA</p>
            <AlertTriangle className="h-4 w-4 text-amber-500 animate-pulse" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tighter text-white">02</div>
            <p className="text-[10px] text-amber-300 font-bold mt-1">SICONFI DISCREPANCY</p>
          </CardContent>
        </Card>
      </div>

      {/* Compliance & Prosperity Alerts */}
      <ComplianceConfrontationCard />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Placeholder para Gráficos */}
        <Card className="border-slate-100 shadow-sm border-2 border-dashed flex items-center justify-center p-12 bg-slate-50/50">
           <div className="text-center group cursor-pointer">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-md group-hover:scale-110 transition-transform">
                 <TrendingUp className="text-indigo-600" />
              </div>
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Gráfico de Evolução Pedagógica</p>
              <p className="text-[10px] text-slate-300 mt-1">Integração com IDEB em tempo real</p>
           </div>
        </Card>

        <Card className="border-slate-100 shadow-sm border-2 border-dashed flex items-center justify-center p-12 bg-slate-50/50">
           <div className="text-center group cursor-pointer">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-md group-hover:scale-110 transition-transform">
                 <DollarSign className="text-emerald-600" />
              </div>
              <p className="text-xs font-black uppercase tracking-widest text-slate-400">Fluxo Financeiro Federal</p>
              <p className="text-[10px] text-slate-300 mt-1">SICONFI / FUNDEB Monitor</p>
           </div>
        </Card>
      </div>
    </div>
  );
}
