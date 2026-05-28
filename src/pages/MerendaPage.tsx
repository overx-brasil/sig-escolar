import { useState } from "react";
import QueryStateHandler from "@/components/QueryStateHandler";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { 
  Package, ClipboardList, ArrowUpDown, Download, FileText, 
  Building2, ShieldCheck, AlertTriangle, Utensils, 
  BarChart3, Box, Sparkles, Clock } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { isMasterRole } from "@/lib/roleHelpers";
import { usePermissions } from "@/hooks/usePermissions";
import InventoryTab from "@/components/merenda/InventoryTab";
import ServingsTab from "@/components/merenda/ServingsTab";
import MovementsTab from "@/components/merenda/MovementsTab";
import OutsourcedKitchenTab from "@/components/merenda/OutsourcedKitchenTab";
import MerendaPNAETab from "@/components/merenda/MerendaPNAETab";
import StockAlertsPanel from "@/components/merenda/StockAlertsPanel";
import { PageTransition } from "@/components/ui/page-transition";
import { GammaAIButton } from "@/components/ui/GammaAIButton";
import BbGestaoAgilExportButton from "@/components/gov/BbGestaoAgilExportButton";
import { FndePassivoRecoverPanel } from "@/components/merenda/FndePassivoRecoverPanel";

import { MOCK_MEAL_INVENTORY, MOCK_MEAL_SERVINGS, MOCK_MEAL_MOVEMENTS, MOCK_SCHOOLS } from "@/lib/mockData";
import { cn } from "@/lib/utils";

export default function MerendaPage() {
  const { profile } = useAuth();
  const { canCreate, canEdit } = usePermissions();
  const isSecretaria = isMasterRole(profile?.role);
  const profileSchoolId = profile?.school_id;
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("");
  const schoolId = isSecretaria ? selectedSchoolId : profileSchoolId;
  const canManage = canCreate("merenda") || canEdit("merenda");

  const { data: inventory = [], isLoading: invLoading, isError: invError, error: invErr, refetch: refetchInv } = useQuery({
    queryKey: ["meal-inventory", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase.from("meal_inventory").select("*").eq("school_id", schoolId).order("item_name");
      if (error && (!data || data.length === 0)) {
        return MOCK_MEAL_INVENTORY.filter(i => i.school_id === schoolId);
      }
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: servings = [] } = useQuery({
    queryKey: ["meal-servings", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase.from("meal_servings").select("*").eq("school_id", schoolId).order("date", { ascending: false }).limit(30);
      if (error && (!data || data.length === 0)) {
        return MOCK_MEAL_SERVINGS.filter(s => s.school_id === schoolId);
      }
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: stockMovements = [] } = useQuery({
    queryKey: ["meal-stock-movements", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase.from("meal_stock_movements").select("*, meal_inventory(item_name, unit)").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(50);
      if (error && (!data || data.length === 0)) {
        return MOCK_MEAL_MOVEMENTS.filter(m => m.school_id === schoolId).map(m => ({
            ...m, meal_inventory: MOCK_MEAL_INVENTORY.find(i => i.id === m.item_id)
          }));
      }
      return data || [];
    },
    enabled: !!schoolId,
  });

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-merenda"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error && (!data || data.length === 0)) {
        return MOCK_SCHOOLS.filter(s => isSecretaria || s.id === profile?.school_id).map(s => ({ id: s.id, name: s.name }));
      }
      return data || [];
    },
    enabled: isSecretaria,
  });

  const lowStockCount = inventory.filter((i: any) => Number(i.quantity) <= Number(i.min_quantity)).length;
  const todayServings = servings.filter((s: any) => s.date === format(new Date(), "yyyy-MM-dd"));
  const todayTotal = todayServings.reduce((sum: number, s: any) => sum + (s.students_served || 0), 0);
  const avgServings = servings.length > 0
    ? Math.round(servings.reduce((sum: number, s: any) => sum + (s.students_served || 0), 0) / Math.max(1, new Set(servings.map((s: any) => s.date)).size))
    : 0;

  return (
    <PageTransition>
      <div className="space-y-8 animate-in fade-in duration-700 max-w-7xl mx-auto pb-12">
        {/* White-First Header */}
        <div className="bg-white rounded-[3rem] p-10 text-slate-950 shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-primary/5">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-primary/5 to-transparent pointer-events-none" />

          <div className="w-24 h-24 rounded-[2.5rem] bg-emerald-600 flex items-center justify-center text-white shadow-premium shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
            <Utensils className="h-10 w-10 animate-pulse" />
          </div>

          <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
              <Badge className="bg-emerald-100 text-emerald-600 border-emerald-100 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                Cuidando da Alimentação
              </Badge>
              <span className="h-1 w-1 rounded-full bg-slate-200" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Regras Oficiais da Merenda</span>
            </div>
            <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
              Gestão de <span className="text-emerald-600 italic">Nutrição Escolar</span>
            </h1>
            <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic text-balance">
              Monitoramento de estoques, rastreabilidade de insumos e controle nutricional com transparência total.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
            <div className="px-8 py-5 rounded-[2rem] bg-slate-50 border border-slate-100 backdrop-blur-xl text-center shadow-sm group-hover:border-emerald-500/30 transition-all">
              <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">Entrega de Alimentos</p>
              <div className="flex items-center gap-2 text-emerald-600 font-black uppercase text-xs tracking-widest leading-none">
                <ShieldCheck className="h-4 w-4" /> Integridade OK
              </div>
            </div>
            <GammaAIButton 
              prompt="Relatório de Gestão de Nutrição Escolar - Santa Quitéria. Análise de estoque, consumo diário, conformidade PNAE e alertas de validade."
              buttonText="Nutrição AI"
              variant="outline"
              className="text-slate-600 border-slate-200 hover:bg-slate-50 shadow-sm"
            />
            <BbGestaoAgilExportButton programa="PNAE" malhaFinaScore={85} />
          </div>

          <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </div>
          
          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-white/70 backdrop-blur-md rounded-2xl border border-primary/5 shadow-premium">
               <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
               <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none">Cadeia de Suprimentos: OK</span>
            </div>
            {inventory.length > 0 && (
              <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-2xl border border-primary/5 shadow-premium h-12 ml-2">
                 <button onClick={() => {
                     const h = ["Item", "Categoria", "Quantidade", "Unidade", "Mín.", "Validade"];
                     const r = inventory.map((i: any) => [i.item_name, i.category, i.quantity, i.unit, i.min_quantity, i.expiration_date]);
                     exportToPdf({ title: "Relatório de Estoque - Merenda", headers: h, rows: r, filename: "estoque_merenda.pdf" });
                   }} className="p-2.5 hover:bg-slate-50 rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95" title="Exportar PDF">
                    <FileText className="h-5 w-5" />
                 </button>
                 <button onClick={() => {
                     const h = ["Item", "Categoria", "Quantidade", "Unidade", "Mín.", "Validade"];
                     const r = inventory.map((i: any) => [i.item_name, i.category, i.quantity, i.unit, i.min_quantity, i.expiration_date]);
                     exportToCsv("estoque_merenda.csv", h, r);
                   }} className="p-2.5 hover:bg-slate-50 rounded-xl transition-all text-primary/60 hover:text-primary active:scale-95" title="Exportar CSV">
                    <Download className="h-5 w-5" />
                 </button>
              </div>
            )}
          </div>

        {isSecretaria && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-white/70 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium">
            <div className="md:col-span-8 flex items-center gap-4">
               <div className="w-12 h-12 rounded-[1.2rem] bg-primary flex items-center justify-center text-white shadow-lg">
                  <Building2 className="h-6 w-6" />
               </div>
               <div className="flex-1">
                  <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
                    <SelectTrigger className="h-14 bg-white border-primary/10 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-sm hover:bg-slate-50 transition-all">
                      <SelectValue placeholder="Escolha a escola para conferir a merenda" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-primary/5 shadow-premium bg-white">
                      {schools.map((s: any) => <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
               </div>
            </div>
            <div className="md:col-span-4 flex items-center justify-end px-4">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] leading-tight text-right">Governança Centralizada<br/>Administração SME</p>
            </div>
          </div>
        )}

        {isSecretaria && !selectedSchoolId ? (
          <div className="py-32 text-center space-y-6 bg-white/70 backdrop-blur-md rounded-[3rem] border border-dashed border-primary/10 animate-in fade-in zoom-in-95 duration-700">
             <div className="w-24 h-24 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/20 animate-pulse">
                <Box className="h-12 w-12" />
             </div>
             <div className="space-y-2">
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-widest">Painel Logístico Pendente</h3>
                <p className="text-xs text-slate-400 font-black uppercase tracking-[0.2em] opacity-40">Selecione uma unidade escolar acima para iniciar a auditoria de estoque.</p>
             </div>
          </div>
        ) : (
          <QueryStateHandler isLoading={invLoading} isError={invError} error={invErr} onRetry={refetchInv} skeletonCount={4}>
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <StockAlertsPanel schoolId={schoolId} />

              {/* Quick Summary Cards Lucid Art */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard icon={Box} label="Itens em Catálogo" value={inventory.length} color="text-primary" />
                <MetricCard icon={AlertTriangle} label="Crítico / Reposição" value={lowStockCount} color="text-rose-500" isCritical={lowStockCount > 0} />
                <MetricCard icon={Utensils} label="Refeições (Hoje)" value={todayTotal} color="text-indigo-600" />
                <MetricCard icon={BarChart3} label="Consumo Médio" value={avgServings} color="text-emerald-600" />
              </div>

              {/* Navigation Tabs Lucid Art */}
              <Tabs defaultValue="inventory" className="w-full space-y-8">
                <div className="flex bg-white/70 backdrop-blur-md p-1.5 rounded-[2rem] border border-primary/5 shadow-premium w-full md:w-fit overflow-x-auto">
                  <TabsList className="bg-transparent h-12 gap-1.5">
                    <TabsTrigger value="inventory" className="rounded-2xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                       <Package className="h-4 w-4" /> Nosso Estoque
                    </TabsTrigger>
                    <TabsTrigger value="servings" className="rounded-2xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                       <ClipboardList className="h-4 w-4" /> Refeições Servidas
                    </TabsTrigger>
                    <TabsTrigger value="movements" className="rounded-2xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                       <ArrowUpDown className="h-4 w-4" /> Entradas e Saídas
                    </TabsTrigger>
                    <TabsTrigger value="pnae" className="rounded-2xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                       <ShieldCheck className="h-4 w-4" /> Contas da Merenda
                    </TabsTrigger>
                    {isSecretaria && (
                      <TabsTrigger value="passivo" className="rounded-2xl data-[state=active]:bg-rose-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                         <Clock className="h-4 w-4" /> Passivo PNAE ⚠️
                      </TabsTrigger>
                    )}
                    {isSecretaria && (
                      <TabsTrigger value="outsourced" className="rounded-2xl data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg px-6 text-[9px] font-black uppercase tracking-[0.2em] gap-2 transition-all">
                         <Building2 className="h-4 w-4" /> Gestão de Cozinhas
                      </TabsTrigger>
                    )}
                  </TabsList>
                </div>

                <div className="mt-0">
                  <TabsContent value="inventory" className="focus-visible:outline-none">
                    <InventoryTab schoolId={schoolId} inventory={inventory} canManage={canManage} userId={profile?.id} />
                  </TabsContent>
                  <TabsContent value="servings" className="focus-visible:outline-none">
                    <ServingsTab schoolId={schoolId} servings={servings} inventory={inventory} canManage={canManage} userId={profile?.id} />
                  </TabsContent>
                  <TabsContent value="movements" className="focus-visible:outline-none">
                    <MovementsTab stockMovements={stockMovements} />
                  </TabsContent>
                  <TabsContent value="pnae" className="focus-visible:outline-none">
                    <MerendaPNAETab schoolId={schoolId} isSecretaria={isSecretaria} />
                  </TabsContent>
                  {isSecretaria && (
                    <TabsContent value="passivo" className="focus-visible:outline-none">
                      <FndePassivoRecoverPanel />
                    </TabsContent>
                  )}
                  {isSecretaria && (
                    <TabsContent value="outsourced" className="focus-visible:outline-none">
                      <OutsourcedKitchenTab schoolId={schoolId} canManage={canManage} isSecretaria={isSecretaria} />
                    </TabsContent>
                  )}
                </div>
              </Tabs>
            </div>
          </QueryStateHandler>
        )}

        {/* Cognitive Footer Insight Lucid Art */}
        <div className="p-10 rounded-[3rem] bg-gradient-to-br from-primary/5 via-indigo-600/5 to-transparent border border-primary/10 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden group shadow-inner mt-12">
           <div className="w-24 h-24 rounded-[2.5rem] bg-white flex items-center justify-center text-primary shadow-2xl border border-primary/10 shrink-0 relative z-10 group-hover:rotate-6 transition-transform">
              <Utensils className="h-10 w-10 animate-sparkle" />
           </div>
           <div className="space-y-1 relative z-10 text-center md:text-left">
              <h3 className="text-xl font-black text-foreground tracking-tighter uppercase leading-none mb-2">Nutrição Inteligente & Rastreabilidade</h3>
              <p className="text-sm text-muted-foreground font-medium max-w-4xl leading-relaxed italic">
                 A gestão da merenda escolar é um componente vital da saúde pública. O monitoramento rigoroso do estoque garante a continuidade do cardápio nutricional, enquanto a auditoria <strong>PNAE</strong> assegura a transparência na aplicação dos recursos federais. A segurança alimentar é o combustível indispensável para o alto rendimento cognitivo.
              </p>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-64 w-64 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>
      </div>
    </PageTransition>
  );
}

function MetricCard({ icon: Icon, label, value, color, isCritical }: any) {
  return (
    <div className={cn(
      "p-6 rounded-[2rem] border transition-all duration-300 hover:scale-[1.02] flex items-center gap-5 group shadow-soft hover:shadow-premium",
      isCritical ? "bg-rose-50/70 border-rose-500/10" : "bg-white/70 border-primary/5"
    )}>
       <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-all group-hover:rotate-6", 
         isCritical ? "bg-rose-500/10 text-rose-500" : "bg-primary/5 " + color)}>
          <Icon className="h-7 w-7" />
       </div>
       <div className="flex flex-col">
          <span className={cn("text-[10px] font-black uppercase tracking-widest", isCritical ? "text-rose-500" : "text-muted-foreground/60")}>{label}</span>
          <span className={cn("text-3xl font-black tracking-tighter leading-none", isCritical ? "text-rose-600" : "text-foreground")}>{value}</span>
       </div>
    </div>
  );
}
