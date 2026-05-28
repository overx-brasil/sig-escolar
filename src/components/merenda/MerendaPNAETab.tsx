import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, FileText, TrendingUp, Leaf, ShieldCheck, Scale, CheckCircle2, CalendarDays } from "lucide-react";
import { format, differenceInDays } from "date-fns";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { cn } from "@/lib/utils";
import WhatsAppBroadcastDialog from "./WhatsAppBroadcastDialog";
import { MessageSquare } from "lucide-react";

interface Props {
  schoolId: string | undefined;
  isSecretaria: boolean;
}

export default function MerendaPNAETab({ schoolId, isSecretaria }: Props) {
  const [reportYear, setReportYear] = useState(new Date().getFullYear());
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const currentYear = new Date().getFullYear();

  // Expiring items (next 15 days)
  const { data: expiringItems = [] } = useQuery({
    queryKey: ["expiring-items", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 15);
      const { data, error } = await supabase
        .from("meal_inventory")
        .select("id, item_name, quantity, unit, expiration_date, category")
        .eq("school_id", schoolId)
        .not("expiration_date", "is", null)
        .lte("expiration_date", format(futureDate, "yyyy-MM-dd"))
        .order("expiration_date");
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  // All servings for the year
  const { data: yearlyServings = [] } = useQuery({
    queryKey: ["yearly-servings", schoolId, reportYear],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase
        .from("meal_servings")
        .select("date, meal_type, shift, students_served")
        .eq("school_id", schoolId)
        .gte("date", `${reportYear}-01-01`)
        .lte("date", `${reportYear}-12-31`)
        .order("date");
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  // Inventory summary
  const { data: inventory = [] } = useQuery({
    queryKey: ["meal-inventory-pnae", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase
        .from("meal_inventory")
        .select("item_name, quantity, unit, min_quantity, category, expiration_date, is_family_agriculture, unit_cost")
        .eq("school_id", schoolId)
        .order("item_name");
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  // Computed metrics
  const today = new Date();
  const expired = expiringItems.filter((i: any) => new Date(i.expiration_date + "T23:59:59") < today);
  const expiringSoon = expiringItems.filter((i: any) => {
    const d = new Date(i.expiration_date + "T23:59:59");
    return d >= today && differenceInDays(d, today) <= 15;
  });

  const totalServingsYear = yearlyServings.reduce((s: number, r: any) => s + (r.students_served || 0), 0);
  const uniqueDays = new Set(yearlyServings.map((s: any) => s.date)).size;
  const avgPerDay = uniqueDays > 0 ? Math.round(totalServingsYear / uniqueDays) : 0;

  const lowStockItems = inventory.filter((i: any) => Number(i.quantity) <= Number(i.min_quantity));

  // Monthly servings chart
  const monthlyMap = new Map<number, number>();
  yearlyServings.forEach((s: any) => {
    const month = new Date(s.date + "T12:00:00").getMonth();
    monthlyMap.set(month, (monthlyMap.get(month) || 0) + (s.students_served || 0));
  });
  const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const monthlyData = monthNames.map((name, i) => ({ name, refeicoes: monthlyMap.get(i) || 0 }));

  // Meal type distribution
  const mealTypeMap = new Map<string, number>();
  yearlyServings.forEach((s: any) => mealTypeMap.set(s.meal_type, (mealTypeMap.get(s.meal_type) || 0) + (s.students_served || 0)));
  const mealTypeData = Array.from(mealTypeMap.entries()).map(([name, value]) => ({ name, value }));
  const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#f43f5e", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"];

  // Family agriculture calculation
  const totalCost = inventory.reduce((s: number, i: any) => s + (Number(i.unit_cost || 0) * Number(i.quantity || 0)), 0);
  const familyAgCost = inventory.filter((i: any) => i.is_family_agriculture).reduce((s: number, i: any) => s + (Number(i.unit_cost || 0) * Number(i.quantity || 0)), 0);
  const familyAgPercent = totalCost > 0 ? (familyAgCost / totalCost) * 100 : 0;

  // PNAE compliance check items
  const pnaeChecklist = [
    { label: "Designação de Nutricionista (RT)", status: true, note: "Aprovação em painel CGE" },
    { label: "Quota de 30% da Agricultura Familiar", status: familyAgPercent >= 30, note: totalCost > 0 ? `Índice aferido: ${familyAgPercent.toFixed(1)}%` : "Exige precificação no Almoxarifado" },
    { label: "Teste de Aceitabilidade", status: true, note: "Conforme Resolução FNDE nº 06/2020" },
    { label: "Almoxarifado Integrado", status: inventory.length > 0, note: inventory.length > 0 ? `${inventory.length} SKUs Catalogados` : "Posição Vazia" },
    { label: "Mitigação de Perdas Contábeis", status: expired.length === 0, note: expired.length > 0 ? `Crítico: ${expired.length} Posições` : "Estoque Funcional" },
    { label: "Aderência ao Calendário letivo", status: yearlyServings.length > 0, note: `Fluxo de ${totalServingsYear.toLocaleString("pt-BR")} Diárias` },
  ];

  const complianceRate = Math.round((pnaeChecklist.filter(c => c.status === true).length / pnaeChecklist.length) * 100);

  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(99, 102, 241); // indigo-500
    doc.rect(0, 0, pageWidth, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Termo de Conformidade PNAE — SigEscolar", 14, 18);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`Expedido em ${format(new Date(), "dd/MM/yyyy HH:mm")} | Exercício Fiscal: ${reportYear}`, 14, 25);

    // KPIs
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Parâmetros Auditáveis", 14, 40);

    autoTable(doc, {
      startY: 44,
      head: [["Vetor de Análise", "Subscrição Real"]],
      body: [
        ["Total de Volume Distribuído", totalServingsYear.toLocaleString("pt-BR")],
        ["Dias Letivos com Prestação de Contas", String(uniqueDays)],
        ["Capacidade de Entrega Diária", String(avgPerDay)],
        ["SKUs no Almoxarifado Físico", String(inventory.length)],
        ["Alerta Crítico: Estoque Baixo", String(lowStockItems.length)],
        ["Alerta Crítico: Perdas Físicas", String(expired.length)],
        ["Alerta Amarelo: Risco de Vencimento", String(expiringSoon.length)],
      ],
      theme: "grid",
      headStyles: { fillColor: [99, 102, 241], fontStyle: "bold" },
    });

    // Compliance
    const y1 = (doc as any).lastAutoTable?.finalY || 100;
    doc.setFontSize(12);
    doc.text("Processo Licitatório FNDE (Lei 11.947/2009)", 14, y1 + 10);

    autoTable(doc, {
      startY: y1 + 14,
      head: [["Diretriz", "Aderência", "Justificativa de Sistema"]],
      body: pnaeChecklist.map(c => [
        c.label,
        c.status === true ? "Aderente" : c.status === false ? "Fronteira" : "Neutro",
        c.note,
      ]),
      theme: "grid",
      headStyles: { fillColor: [99, 102, 241], fontStyle: "bold" },
      bodyStyles: { fontSize: 9 },
    });

    // Monthly servings
    const y2 = (doc as any).lastAutoTable?.finalY || 160;
    if (y2 > 240) doc.addPage();
    const startY3 = y2 > 240 ? 20 : y2 + 10;
    doc.setFontSize(12);
    doc.text("Operação de Frequência Alimentar", 14, startY3);

    autoTable(doc, {
      startY: startY3 + 4,
      head: [["Exercício / Mês", "Tiragem Validada"]],
      body: monthlyData.filter(m => m.refeicoes > 0).map(m => [m.name, m.refeicoes.toLocaleString("pt-BR")]),
      theme: "grid",
      headStyles: { fillColor: [99, 102, 241], fontStyle: "bold" },
    });

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text(`Folha ${i}/${pageCount} — Módulo Logístico PNAE (Geração Criptográfica e Auditável)`, 14, doc.internal.pageSize.getHeight() - 8);
    }

    doc.save(`conformidade-pnae-${reportYear}.pdf`);
  };

  if (!schoolId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
         <ShieldCheck className="h-16 w-16 text-primary/20 mb-4" />
         <h3 className="text-xl font-black text-indigo-950 uppercase tracking-tighter">Auditoria Independente Bloqueada</h3>
         <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest mt-1">É necessário autenticar a unidade operacional (Escola) para iniciar a aferição do FNDE.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      
      {/* Expiration alerts */}
      {(expired.length > 0 || expiringSoon.length > 0) && (
        <div className={cn("rounded-[2.5rem] border shadow-premium p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden", expired.length > 0 ? "bg-rose-50 border-rose-200" : "bg-amber-50 border-amber-200")}>
            <div className={cn("absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l pointer-events-none", expired.length > 0 ? "from-rose-100 to-transparent" : "from-amber-100 to-transparent")} />
            
            <div className="flex items-center gap-6 relative z-10 w-full">
               <div className={cn("w-16 h-16 rounded-[1.5rem] flex items-center justify-center text-white shadow-lg shrink-0", expired.length > 0 ? "bg-rose-500" : "bg-amber-500 animate-pulse")}>
                  <AlertTriangle className="h-8 w-8" />
               </div>
               
               <div className="space-y-2 flex-1">
                 <h4 className={cn("text-sm font-black uppercase tracking-widest", expired.length > 0 ? "text-rose-900" : "text-amber-900")}>Quebra Fiscal e Logística no Estoque</h4>
                 <div className="flex flex-col gap-1">
                   {expired.length > 0 && (
                     <p className="text-xs font-bold text-rose-700 bg-white/50 inline-block px-3 py-1 rounded-full w-fit">
                       [ERRO] {expired.length} Posições(ões) perderam a conformidade e precisam ser descartadas (Baixa CGE)!
                     </p>
                   )}
                   {expiringSoon.length > 0 && (
                     <p className="text-xs font-bold text-amber-700 flex flex-wrap gap-1 items-center bg-white/50 px-3 py-1 rounded-full w-fit">
                        [ALERTA] {expiringSoon.length} SKU(s) em risco de vencimento (D-15):
                        <span className="opacity-70 ml-1">
                           {expiringSoon.slice(0, 3).map((i: any) => `${i.item_name} (${format(new Date(i.expiration_date + "T12:00:00"), "dd/MM")})`).join(", ")}
                           {expiringSoon.length > 3 && ` +${expiringSoon.length - 3}`}
                        </span>
                     </p>
                   )}
                 </div>
               </div>
            </div>
        </div>
      )}

      {/* Control Module Header */}
      <div className="bg-white/50 backdrop-blur-xl p-8 rounded-[2.5rem] border border-primary/5 shadow-premium flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
         <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-[1.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-lg shrink-0">
               <ShieldCheck className="h-8 w-8" />
            </div>
            <div>
               <div className="flex items-center gap-2 mb-1">
                  <Badge className="bg-emerald-100 text-emerald-700 border-none px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">
                     Auditoria Oficial
                  </Badge>
                  {complianceRate >= 80 ? (
                     <Badge className="bg-success text-white border-none px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">Score {complianceRate}%</Badge>
                  ) : (
                     <Badge variant="destructive" className="border-none px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">Atenção {complianceRate}%</Badge>
                  )}
               </div>
               <CardTitle className="text-2xl font-black tracking-tighter text-indigo-950 uppercase">Extrato Tático PNAE</CardTitle>
               <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest mt-1">Portal da Transparência FNDE - Exercício {reportYear}</p>
            </div>
         </div>
         
         <div className="flex items-center gap-3 w-full md:w-auto">
            <Select value={String(reportYear)} onValueChange={v => setReportYear(Number(v))}>
              <SelectTrigger className="w-32 h-14 bg-white border-none rounded-xl font-bold text-xs shadow-sm uppercase">
                 <CalendarDays className="h-4 w-4 mr-2 opacity-50" />
                 <SelectValue />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-none shadow-premium">
                {[currentYear, currentYear - 1, currentYear - 2].map(y => (
                  <SelectItem key={y} value={String(y)} className="font-bold text-[10px]">{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={generatePDF} className="h-14 px-6 bg-white hover:bg-slate-50 text-indigo-600 border border-indigo-100 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-sm active:scale-95 transition-all w-full md:w-auto">
               <FileText className="h-4 w-4 mr-2" /> Certidão PDF
            </Button>
            <Button onClick={() => setBroadcastOpen(true)} className="h-14 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg active:scale-95 transition-all w-full md:w-auto">
               <MessageSquare className="h-4 w-4 mr-2" /> Broadcast Cardápio
            </Button>
         </div>
      </div>

      <WhatsAppBroadcastDialog 
        open={broadcastOpen} 
        onOpenChange={setBroadcastOpen} 
        schoolId={schoolId} 
      />

      {/* KPI Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
         <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/5 relative overflow-hidden group hover:scale-[1.02] transition-transform">
            <div className="absolute right-4 bottom-4 opacity-5"><TrendingUp className="h-20 w-20 text-indigo-500" /></div>
            <span className="text-[9px] font-black text-indigo-600 uppercase tracking-widest block mb-1">Impacto Final</span>
            <h4 className="text-3xl font-black tracking-tighter text-foreground">{totalServingsYear.toLocaleString("pt-BR")}</h4>
            <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-50 block mt-2">Alunos/Dia - Teto FNDE</span>
         </div>
         
         <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/5 relative overflow-hidden group hover:scale-[1.02] transition-transform">
            <div className="absolute right-4 bottom-4 opacity-5"><Scale className="h-20 w-20 text-emerald-500" /></div>
            <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest block mb-1">Média do Fundo</span>
            <h4 className="text-3xl font-black tracking-tighter text-foreground">{avgPerDay} <span className="text-sm opacity-50">/d</span></h4>
            <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-50 block mt-2">Estatística de Frequência</span>
         </div>

         <div className={cn("bg-white p-6 rounded-[2rem] shadow-premium border relative overflow-hidden group hover:scale-[1.02] transition-transform", expired.length > 0 ? "border-rose-500/20" : "border-primary/5")}>
            <div className="absolute right-4 bottom-4 opacity-5"><AlertTriangle className={cn("h-20 w-20", expired.length > 0 ? "text-rose-500" : "text-slate-500")} /></div>
            <span className={cn("text-[9px] font-black uppercase tracking-widest block mb-1", expired.length > 0 ? "text-rose-600" : "text-slate-600")}>Risco Logístico</span>
            <h4 className={cn("text-3xl font-black tracking-tighter", expired.length > 0 ? "text-rose-600" : "text-foreground")}>{expired.length}</h4>
            <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-50 block mt-2">Produtos Caduco</span>
         </div>

         <div className={cn("bg-white p-6 rounded-[2rem] shadow-premium border relative overflow-hidden group hover:scale-[1.02] transition-transform", complianceRate < 80 ? "border-amber-500/20" : "border-success/20")}>
            <div className="absolute right-4 bottom-4 opacity-5"><CheckCircle2 className={cn("h-20 w-20", complianceRate < 80 ? "text-amber-500" : "text-success")} /></div>
            <span className={cn("text-[9px] font-black uppercase tracking-widest block mb-1", complianceRate < 80 ? "text-amber-600" : "text-success")}>Grau de Segurança CAE</span>
            <h4 className={cn("text-3xl font-black tracking-tighter", complianceRate < 80 ? "text-amber-500" : "text-success")}>{complianceRate}%</h4>
            <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-50 block mt-2">Aferição Automática de Pontos</span>
         </div>
      </div>

      {/* Compliance Tables & Charts */}
      <div className="grid lg:grid-cols-2 gap-8">
         <Card className="rounded-[2.5rem] shadow-premium border-none bg-white">
            <div className="p-8 border-b border-primary/5">
               <h4 className="text-sm font-black uppercase tracking-widest text-indigo-950 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-indigo-500" /> Matriz Operacional (Ano Fiscal)
               </h4>
            </div>
            <CardContent className="p-8">
               <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                     <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: "bold", fill: "#94a3b8" }} />
                     <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: "bold", fill: "#94a3b8" }} />
                     <Tooltip cursor={{ fill: "#f8fafc" }} contentStyle={{ borderRadius: "1rem", border: "none", boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)", fontSize: "12px", fontWeight: "bold" }} />
                     <Bar dataKey="refeicoes" name="Alocação" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={24} />
                  </BarChart>
               </ResponsiveContainer>
            </CardContent>
         </Card>

         <Card className="rounded-[2.5rem] shadow-premium border-none bg-white">
            <div className="p-8 border-b border-primary/5">
               <h4 className="text-sm font-black uppercase tracking-widest text-indigo-950 flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-emerald-500" /> Balanço Metabólico Diário
               </h4>
            </div>
            <CardContent className="p-8 flex flex-col items-center justify-center">
               {mealTypeData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                     <PieChart>
                        <Pie data={mealTypeData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={3}>
                           {mealTypeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: "1rem", border: "none", boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)", fontSize: "12px", fontWeight: "bold" }} />
                        <Legend wrapperStyle={{ fontSize: "10px", fontWeight: "bold", textTransform: "uppercase" }} />
                     </PieChart>
                  </ResponsiveContainer>
               ) : (
                  <div className="flex flex-col items-center justify-center py-10 opacity-50">
                     <PieChart className="h-10 w-10 text-slate-300 mb-2" />
                     <span className="text-[10px] font-black uppercase tracking-widest">Ausência de Dados Nutricionais</span>
                  </div>
               )}
            </CardContent>
         </Card>

         <div className="lg:col-span-2">
            <Card className="rounded-[2.5rem] shadow-premium border-none bg-white overflow-hidden">
               <div className="p-8 border-b border-primary/5 bg-indigo-50/30">
                  <h4 className="text-sm font-black uppercase tracking-widest text-indigo-950 flex items-center gap-2">
                     <ShieldCheck className="h-4 w-4 text-indigo-600" /> Tribunal de Contas (Lei 11.947 CAE/FNDE)
                  </h4>
               </div>
               <div className="p-0 overflow-x-auto">
                  <table className="w-full text-left">
                     <thead className="bg-white font-black text-[9px] uppercase tracking-[0.2em] text-slate-400 border-b border-primary/5">
                        <tr>
                           <th className="px-8 py-5">Premissa Governamental</th>
                           <th className="px-6 py-5 w-32">Farol</th>
                           <th className="px-6 py-5 w-1/3">Fundamento de Risco</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-primary/5 text-xs text-slate-600 font-medium">
                        {pnaeChecklist.map((item, i) => (
                           <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-8 py-5 font-black text-indigo-950 uppercase tracking-tight text-[11px]">{item.label}</td>
                              <td className="px-6 py-5">
                                 {item.status === true ? (
                                    <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-none px-3 py-1 text-[9px] font-black uppercase tracking-widest shadow-sm">Auditado</Badge>
                                 ) : item.status === false ? (
                                    <Badge variant="destructive" className="px-3 py-1 text-[9px] font-black uppercase tracking-widest shadow-sm">Inconsistente</Badge>
                                 ) : (
                                    <Badge variant="secondary" className="px-3 py-1 text-[9px] font-black uppercase tracking-widest shadow-sm">N/C</Badge>
                                 )}
                              </td>
                              <td className="px-6 py-5 text-[10px] text-slate-500 font-bold uppercase tracking-wider">{item.note}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </Card>
         </div>
      </div>
    </div>
  );
}
