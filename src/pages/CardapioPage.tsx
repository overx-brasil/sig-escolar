import { useState } from "react";
import QueryStateHandler from "@/components/QueryStateHandler";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Download, FileText, Utensils, Leaf, Apple, UtensilsCrossed, Smile, Sparkles, Fingerprint, Activity, Filter, MessageCircle } from "lucide-react";
import { exportToCsv } from "@/lib/exportCsv";
import { exportToPdf } from "@/lib/exportPdf";
import { format, startOfWeek } from "date-fns";
import { isMasterRole } from "@/lib/roleHelpers";
import { usePermissions } from "@/hooks/usePermissions";
import { Badge } from "@/components/ui/badge";
import RecipesTab from "@/components/merenda/RecipesTab";
import NutritionDashboardTab from "@/components/merenda/NutritionDashboardTab";
import MenuPlanningTab from "@/components/cardapio/MenuPlanningTab";
import AcceptabilityTab from "@/components/cardapio/AcceptabilityTab";
import { PageTransition } from "@/components/ui/page-transition";

const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta"];

export default function CardapioPage() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const { canCreate, canEdit } = usePermissions();
  const isSecretaria = isMasterRole(profile?.role);
  const profileSchoolId = profile?.school_id;
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>("");
  const schoolId = isSecretaria ? selectedSchoolId : profileSchoolId;
  const canManage = canCreate("cardapio") || canEdit("cardapio");
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);

  const [weekStart, setWeekStart] = useState(() => {
    const now = new Date();
    const start = startOfWeek(now, { weekStartsOn: 1 });
    return format(start, "yyyy-MM-dd");
  });

  const { data: menuItems = [], isLoading: menuLoading, isError: menuError, error: menuErr, refetch: refetchMenu } = useQuery({
    queryKey: ["meal-menu", schoolId, weekStart],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await supabase.from("meal_menu_items").select("*").eq("school_id", schoolId).eq("week_start_date", weekStart);
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-cardapio"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
    enabled: isSecretaria,
  });

  const handleExport = (type: 'csv' | 'pdf') => {
    if (menuItems.length === 0) return;
    const headers = ["Dia", "Tipo", "Turno", "Descrição"];
    const rows = menuItems.map((i: any) => [DAYS[i.day_of_week] || i.day_of_week, i.meal_type, i.shift, i.description]);
    
    if (type === 'csv') {
      exportToCsv("cardapio.csv", headers, rows);
    } else {
      exportToPdf({ title: "Cardápio Semanal", headers, rows, filename: "cardapio.pdf" });
    }
  };

  const handleSendWhatsApp = async () => {
    try {
      setIsSendingWhatsApp(true);
      if (!schoolId) {
        toast.error("Selecione uma escola primeiro.");
        return;
      }
      
      const { data, error } = await supabase.functions.invoke("send-cardapio-whatsapp", {
        body: { schoolId, weekStart, action: "send_menu" }
      });

      if (error) throw error;
      toast.success("Cardápio aprovado e enviado para a fila do WhatsApp!");
      
    } catch (e: any) {
      console.error(e);
      toast.error(e.message || "Erro ao enviar WhatsApp.");
    } finally {
      setIsSendingWhatsApp(false);
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-[#F8F9FE] p-4 md:p-8 space-y-8 animate-in fade-in duration-700">
        {/* Lucid Art Header */}
        <header className="relative overflow-hidden bg-gradient-to-br from-[#6366f1] via-[#8b5cf6] to-[#a855f7] rounded-[2.5rem] p-8 md:p-12 text-white shadow-premium group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:rotate-12 transition-transform duration-700">
             <UtensilsCrossed className="h-48 w-48" />
          </div>
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Badge className="bg-white/20 hover:bg-white/30 text-white border-none backdrop-blur-md px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                  <Sparkles className="h-3 w-3" /> Gabinete de Nutrição & Segurança Alimentar
                </Badge>
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Sistema Monitorado" />
              </div>
              
              <div className="space-y-1">
                <h1 className="text-4xl md:text-6xl font-black tracking-tighter leading-none uppercase">
                   Rede de <br /> <span className="text-white/70">Cardápios</span>
                </h1>
                <p className="max-w-md text-sm md:text-base font-medium text-white/60 leading-relaxed tracking-wide">
                   Controle especializado do PNAE (Programa Nacional de Alimentação Escolar).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
               {menuItems.length > 0 && (
                 <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => handleExport('csv')} 
                      className="bg-white/10 hover:bg-white/20 border-white/20 text-white h-12 rounded-2xl font-black text-xs uppercase tracking-widest px-6"
                    >
                      <Download className="h-4 w-4 mr-2" /> CSV
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => handleExport('pdf')} 
                      className="bg-white/10 hover:bg-white/20 border-white/20 text-white h-12 rounded-2xl font-black text-xs uppercase tracking-widest px-6"
                    >
                      <FileText className="h-4 w-4 mr-2" /> PDF
                    </Button>
                    {canManage && (
                      <Button 
                        variant="default" 
                        onClick={handleSendWhatsApp}
                        disabled={isSendingWhatsApp}
                        className="bg-emerald-500 hover:bg-emerald-600 border-none text-white h-12 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-xl shadow-emerald-500/20 ml-2"
                      >
                        <MessageCircle className={`h-4 w-4 mr-2 ${isSendingWhatsApp ? 'animate-spin' : ''}`} /> 
                        {isSendingWhatsApp ? "Enviando..." : "Enviar WhatsApp"}
                      </Button>
                    )}
                 </div>
               )}
            </div>
          </div>
        </header>

        {/* Command Station (School Selection) */}
        {isSecretaria && (
          <div className="bg-white/50 backdrop-blur-xl p-5 rounded-[2.5rem] border border-primary/5 shadow-premium flex items-center gap-5">
            <div className="w-12 h-12 rounded-2xl bg-primary/5 flex items-center justify-center text-primary shadow-inner shrink-0">
               <Activity className="h-6 w-6" />
            </div>
            <div className="flex-1">
               <Select value={selectedSchoolId} onValueChange={setSelectedSchoolId}>
                  <SelectTrigger className="h-14 bg-white/60 border-primary/5 rounded-2xl font-black text-xs uppercase tracking-widest px-6 shadow-sm hover:border-primary/20 transition-all w-full md:w-[400px]">
                     <div className="flex items-center gap-3">
                        <Filter className="h-4 w-4 text-primary/60" />
                        <SelectValue placeholder="Jurisdição Escolar" />
                     </div>
                  </SelectTrigger>
                  <SelectContent className="rounded-2xl border-primary/10 shadow-premium p-1">
                     {schools.map((s: any) => <SelectItem key={s.id} value={s.id} className="rounded-xl font-bold text-[10px] py-3 uppercase tracking-widest">{s.name}</SelectItem>)}
                  </SelectContent>
               </Select>
            </div>
            <Badge variant="outline" className="hidden lg:flex border-primary/10 text-primary/60 rounded-full h-8 px-4 text-[9px] font-black uppercase tracking-widest bg-white/40">Filtro Administrativo Ativo</Badge>
          </div>
        )}

        <QueryStateHandler isLoading={menuLoading} isError={menuError} error={menuErr} onRetry={refetchMenu} isEmpty={!schoolId} emptyMessage="Selecione uma unidade de ensino para visualizar as diretrizes nutricionais.">
          <Tabs defaultValue="cardapio" className="space-y-8">
            <div className="bg-white/50 backdrop-blur-xl p-3 rounded-[2.5rem] border border-primary/5 shadow-premium inline-flex w-auto sticky top-4 z-50">
               <TabsList className="bg-transparent gap-2 h-auto p-0 border-none">
                <TabsTrigger value="cardapio" className="rounded-2xl px-6 py-4 data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-lg font-black text-[9px] uppercase tracking-[0.15em] transition-all flex items-center gap-3 border-none opacity-60 data-[state=active]:opacity-100">
                  <Utensils className="h-4 w-4" /> Planejamento
                </TabsTrigger>
                <TabsTrigger value="fichas" className="rounded-2xl px-6 py-4 data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-lg font-black text-[9px] uppercase tracking-[0.15em] transition-all flex items-center gap-3 border-none opacity-60 data-[state=active]:opacity-100">
                  <Leaf className="h-4 w-4" /> Fichas Técnicas
                </TabsTrigger>
                <TabsTrigger value="nutricao" className="rounded-2xl px-6 py-4 data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-lg font-black text-[9px] uppercase tracking-[0.15em] transition-all flex items-center gap-3 border-none opacity-60 data-[state=active]:opacity-100">
                  <Apple className="h-4 w-4" /> Performance
                </TabsTrigger>
                <TabsTrigger value="aceitabilidade" className="rounded-2xl px-6 py-4 data-[state=active]:bg-amber-600 data-[state=active]:text-white data-[state=active]:shadow-lg font-black text-[9px] uppercase tracking-[0.15em] transition-all flex items-center gap-3 border-none opacity-60 data-[state=active]:opacity-100">
                  <Smile className="h-4 w-4" /> Aceitabilidade
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="cardapio" className="m-0 focus-visible:outline-none focus-visible:ring-0">
              <MenuPlanningTab schoolId={schoolId} weekStart={weekStart} setWeekStart={setWeekStart} menuItems={menuItems} canManage={canManage} queryClient={queryClient} userId={profile?.id} />
            </TabsContent>
            <TabsContent value="fichas" className="m-0 focus-visible:outline-none focus-visible:ring-0">
              <RecipesTab schoolId={schoolId} canManage={canManage} userId={profile?.id} />
            </TabsContent>
            <TabsContent value="nutricao" className="m-0 focus-visible:outline-none focus-visible:ring-0">
              <NutritionDashboardTab schoolId={schoolId} weekStart={weekStart} />
            </TabsContent>
            <TabsContent value="aceitabilidade" className="m-0 focus-visible:outline-none focus-visible:ring-0">
              <AcceptabilityTab schoolId={schoolId} canManage={canManage} queryClient={queryClient} userId={profile?.id} />
            </TabsContent>
          </Tabs>
        </QueryStateHandler>

        {/* Footer Insight */}
        <footer className="mt-12 p-8 rounded-[2.5rem] bg-indigo-600/5 border border-indigo-600/10 flex flex-col md:flex-row items-center gap-6 group hover:bg-indigo-600/10 transition-colors duration-500">
           <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-indigo-600 shadow-premium shrink-0 group-hover:scale-110 transition-transform">
              <Fingerprint className="h-7 w-7" />
           </div>
           <div className="text-center md:text-left flex-1">
              <h5 className="text-[11px] font-black uppercase tracking-[0.2em] text-indigo-900 leading-none">Auditoria de Segurança Alimentar (PNAE)</h5>
              <p className="text-xs text-indigo-900/60 font-medium mt-2 leading-relaxed max-w-2xl">
                 Este sistema monitora automaticamente o equilíbrio nutricional e a variabilidade dos itens servidos, garantindo o cumprimento legal das diretrizes federais de nutrição.
              </p>
           </div>
           <Badge variant="outline" className="ml-auto border-indigo-200 text-indigo-600 rounded-full h-8 px-5 text-[10px] font-black uppercase tracking-widest hidden md:flex">Padrão 2026/2 Ativo</Badge>
        </footer>
      </div>
    </PageTransition>
  );
}
