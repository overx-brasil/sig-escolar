import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format } from "date-fns";
import { Building2, Truck, Leaf, Activity, Sparkles, MapPin } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { logAudit } from "@/lib/auditLog";
import { cn } from "@/lib/utils";

const VEHICLE_CO2: Record<string, number> = {
  Carro: 0.21,
  Van: 0.27,
  "Caminhão": 0.35,
  Moto: 0.12,
  Bicicleta: 0,
};

const PACKAGING_CO2: Record<string, number> = {
  "Descartável plástico": 0.08,
  "Descartável biodegradável": 0.03,
  "Retornável": 0.005,
  "Marmita inox": 0.005,
};

const WASTE_CO2_PER_KG = 2.5;
const AVG_MEAL_WEIGHT_KG = 0.35;

interface Props {
  schoolId: string | undefined;
  canManage: boolean;
  isSecretaria: boolean;
}

export default function OutsourcedKitchenTab({ schoolId, canManage, isSecretaria }: Props) {
  const queryClient = useQueryClient();
  const [kitchenDialog, setKitchenDialog] = useState(false);
  const [deliveryDialog, setDeliveryDialog] = useState(false);
  const [kitchenForm, setKitchenForm] = useState({
    company_name: "", cnpj: "", contact_name: "", contact_phone: "",
    contract_number: "", meals_per_day: "", has_sustainability_certification: false,
    uses_local_suppliers: false, uses_organic: false,
  });
  const [deliveryForm, setDeliveryForm] = useState({
    kitchen_id: "", school_id: schoolId || "", delivery_date: format(new Date(), "yyyy-MM-dd"),
    meal_type: "Almoço", meals_ordered: "", meals_delivered: "", meals_consumed: "", meals_wasted: "0",
    delivery_distance_km: "", delivery_vehicle_type: "Van", packaging_type: "Descartável plástico",
    temperature_check: true, packaging_quality: "Adequada", taste_rating: "4", observations: "",
  });

  const { data: kitchens = [] } = useQuery({
    queryKey: ["outsourced-kitchens"],
    queryFn: async () => {
      const { data, error } = await supabase.from("outsourced_kitchens").select("*").eq("is_active", true).order("company_name");
      if (error) throw error;
      return data;
    },
  });

  const { data: deliveries = [] } = useQuery({
    queryKey: ["kitchen-deliveries", schoolId],
    queryFn: async () => {
      let query = supabase.from("kitchen_meal_deliveries").select("*, outsourced_kitchens(company_name), schools(name)").order("delivery_date", { ascending: false }).limit(100);
      if (schoolId && !isSecretaria) query = query.eq("school_id", schoolId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const addKitchenMutation = useMutation({
    mutationFn: async () => {
      if (!kitchenForm.company_name.trim()) throw new Error("Nome da empresa é obrigatório");
      const { error } = await supabase.from("outsourced_kitchens").insert({
        company_name: kitchenForm.company_name,
        cnpj: kitchenForm.cnpj || null,
        contact_name: kitchenForm.contact_name || null,
        contact_phone: kitchenForm.contact_phone || null,
        contract_number: kitchenForm.contract_number || null,
        meals_per_day: Number(kitchenForm.meals_per_day) || null,
        has_sustainability_certification: kitchenForm.has_sustainability_certification,
        uses_local_suppliers: kitchenForm.uses_local_suppliers,
        uses_organic: kitchenForm.uses_organic,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outsourced-kitchens"] });
      logAudit({ action: "INSERT", table_name: "outsourced_kitchens", module: "merenda", new_values: { company_name: kitchenForm.company_name } });
      setKitchenDialog(false);
      setKitchenForm({ company_name: "", cnpj: "", contact_name: "", contact_phone: "", contract_number: "", meals_per_day: "", has_sustainability_certification: false, uses_local_suppliers: false, uses_organic: false });
      toast.success("Empresa credenciada com sucesso!");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const addDeliveryMutation = useMutation({
    mutationFn: async () => {
      if (!deliveryForm.kitchen_id) throw new Error("Selecione uma cozinha");
      const sid = deliveryForm.school_id || schoolId;
      if (!sid) throw new Error("Selecione uma escola");
      const distance = Number(deliveryForm.delivery_distance_km) || 0;
      const wasted = Number(deliveryForm.meals_wasted) || 0;
      const deliveryCo2 = distance * (VEHICLE_CO2[deliveryForm.delivery_vehicle_type] || 0.21);
      const wasteCo2 = wasted * AVG_MEAL_WEIGHT_KG * WASTE_CO2_PER_KG;
      const delivered = Number(deliveryForm.meals_delivered) || 0;
      const packagingCo2 = delivered * (PACKAGING_CO2[deliveryForm.packaging_type] || 0.08);
      const totalCo2 = deliveryCo2 + wasteCo2 + packagingCo2;

      const { error } = await supabase.from("kitchen_meal_deliveries").insert({
        kitchen_id: deliveryForm.kitchen_id,
        school_id: sid,
        delivery_date: deliveryForm.delivery_date,
        meal_type: deliveryForm.meal_type,
        meals_ordered: Number(deliveryForm.meals_ordered),
        meals_delivered: delivered,
        meals_consumed: Number(deliveryForm.meals_consumed) || null,
        meals_wasted: wasted,
        delivery_distance_km: distance,
        delivery_vehicle_type: deliveryForm.delivery_vehicle_type,
        delivery_co2_kg: Number(deliveryCo2.toFixed(3)),
        waste_co2_kg: Number(wasteCo2.toFixed(3)),
        packaging_type: deliveryForm.packaging_type,
        packaging_co2_kg: Number(packagingCo2.toFixed(3)),
        total_co2_kg: Number(totalCo2.toFixed(3)),
        temperature_check: deliveryForm.temperature_check,
        packaging_quality: deliveryForm.packaging_quality,
        taste_rating: Number(deliveryForm.taste_rating),
        observations: deliveryForm.observations || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["kitchen-deliveries"] });
      setDeliveryDialog(false);
      toast.success("Entrega processada e Carga CO₂ atualizada");
    },
    onError: (e: any) => toast.error(e.message),
  });

  // Dashboard metrics
  const totalMeals = deliveries.reduce((s: number, d: any) => s + (d.meals_delivered || 0), 0);
  const totalWasted = deliveries.reduce((s: number, d: any) => s + (d.meals_wasted || 0), 0);
  const wasteRate = totalMeals > 0 ? ((totalWasted / totalMeals) * 100).toFixed(1) : "0";
  const totalDeliveryCo2 = deliveries.reduce((s: number, d: any) => s + (d.delivery_co2_kg || 0), 0);
  const totalWasteCo2 = deliveries.reduce((s: number, d: any) => s + (d.waste_co2_kg || 0), 0);
  const totalPackagingCo2 = deliveries.reduce((s: number, d: any) => s + (d.packaging_co2_kg || 0), 0);
  const totalCo2 = totalDeliveryCo2 + totalWasteCo2 + totalPackagingCo2;

  const co2PieData = [
    { name: "Logística", value: Number(totalDeliveryCo2.toFixed(2)), color: "#6366f1" },
    { name: "Desperdício", value: Number(totalWasteCo2.toFixed(2)), color: "#f43f5e" },
    { name: "Invólucro", value: Number(totalPackagingCo2.toFixed(2)), color: "#f59e0b" },
  ].filter(d => d.value > 0);

  // CO2 by school
  const schoolCo2Map = new Map<string, number>();
  deliveries.forEach((d: any) => {
    const name = d.schools?.name || "Sem escola";
    schoolCo2Map.set(name, (schoolCo2Map.get(name) || 0) + (d.total_co2_kg || 0));
  });
  const schoolCo2Data = Array.from(schoolCo2Map.entries()).map(([name, value]) => ({ name: name.substring(0, 20), co2: Number(value.toFixed(2)) })).sort((a, b) => b.co2 - a.co2);

  const { data: schools = [] } = useQuery({
    queryKey: ["schools-kitchen"],
    queryFn: async () => {
      const { data, error } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      if (error) throw error;
      return data;
    },
    enabled: isSecretaria,
  });

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Control Station */}
      <div className="bg-white/50 backdrop-blur-xl p-8 rounded-[2.5rem] border border-primary/5 shadow-premium flex flex-col md:flex-row items-center gap-8 relative overflow-hidden group">
         <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-indigo-50 to-transparent pointer-events-none" />
         <div className="w-24 h-24 rounded-[2rem] bg-indigo-600 flex items-center justify-center text-white shadow-lg shrink-0 overflow-hidden relative group">
            <Building2 className="h-10 w-10 relative z-10 group-hover:scale-110 transition-transform" />
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 opacity-50" />
         </div>
         <div className="flex-1 text-center md:text-left relative z-10">
            <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
               <Badge className="bg-indigo-100 text-indigo-600 border-none px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">Contratos & Operações</Badge>
               <Sparkles className="h-3 w-3 text-indigo-400 animate-pulse" />
            </div>
            <h3 className="text-3xl font-black text-foreground tracking-tighter uppercase leading-none mb-3">Gestão de <span className="text-indigo-600">Terceirizadas</span></h3>
            <p className="text-xs text-muted-foreground font-medium max-w-sm leading-relaxed">Painel logístico PNAE. Monitoramento de parceiras, emissão de CO₂ nas frotas e credenciamento de contratos de alimentação escolar.</p>
         </div>
         <div className="flex gap-4 relative z-10 flex-col sm:flex-row">
            {canManage && (
              <>
                 <Dialog open={kitchenDialog} onOpenChange={setKitchenDialog}>
                   <DialogTrigger asChild>
                      <Button className="h-14 px-6 bg-white hover:bg-slate-50 text-indigo-600 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg border border-indigo-100 active:scale-95 transition-all w-full flex gap-2">
                         <Building2 className="h-4 w-4" /> Credenciar Cozinha
                      </Button>
                   </DialogTrigger>
                   <DialogContent className="rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden max-w-2xl flex flex-col">
                      <div className="bg-gradient-to-br from-indigo-600 to-indigo-900 p-8 text-white relative">
                         <div className="flex items-center justify-between mb-4 relative z-10">
                            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                               <Building2 className="h-5 w-5" />
                            </div>
                            <Badge className="bg-white/20 border-none text-white text-[9px] font-black uppercase tracking-widest">Processo Licitatório</Badge>
                         </div>
                         <DialogTitle className="text-2xl font-black tracking-tighter uppercase relative z-10">Qualificação de Prestador</DialogTitle>
                         <DialogDescription className="text-indigo-200 mt-2 text-xs relative z-10">Registre o parceiro B2B que efetuará o preparo logístico das merendas.</DialogDescription>
                         <Building2 className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10" />
                      </div>
                      <div className="p-8 space-y-6 bg-[#F8F9FE] max-h-[70vh] overflow-y-auto">
                         <div className="grid grid-cols-1 gap-6">
                            <div className="space-y-2">
                               <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Razão Social / Fantasia</label>
                               <Input placeholder="Empresa S.A." value={kitchenForm.company_name} onChange={e => setKitchenForm({ ...kitchenForm, company_name: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                            </div>
                         </div>
                         <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                               <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">CNPJ Mestre</label>
                               <Input placeholder="00.000.000/0001-00" value={kitchenForm.cnpj} onChange={e => setKitchenForm({ ...kitchenForm, cnpj: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                            </div>
                            <div className="space-y-2">
                               <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Capacidade (Refeições/dia)</label>
                               <Input type="number" placeholder="Operação Máxima" value={kitchenForm.meals_per_day} onChange={e => setKitchenForm({ ...kitchenForm, meals_per_day: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                            </div>
                         </div>
                         <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-2">
                               <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Representante</label>
                               <Input placeholder="Nome do contato" value={kitchenForm.contact_name} onChange={e => setKitchenForm({ ...kitchenForm, contact_name: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                            </div>
                            <div className="space-y-2">
                               <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Telefone Fiscal</label>
                               <Input placeholder="(00) 00000-0000" value={kitchenForm.contact_phone} onChange={e => setKitchenForm({ ...kitchenForm, contact_phone: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                            </div>
                         </div>
                         <div className="grid grid-cols-1 gap-6">
                            <div className="space-y-2">
                               <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Instrumento / Contrato º</label>
                               <Input placeholder="Identificação Contratual" value={kitchenForm.contract_number} onChange={e => setKitchenForm({ ...kitchenForm, contract_number: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                            </div>
                         </div>
                         <div className="bg-white p-6 rounded-[1.5rem] shadow-sm border border-primary/5 space-y-4">
                            <h5 className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-indigo-950 mb-2">
                               <Leaf className="h-4 w-4 text-emerald-500" /> Parâmetros ESG PNAE
                            </h5>
                            <div className="flex items-center justify-between">
                               <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Auditoria Sustentável Certificada</Label>
                               <Switch checked={kitchenForm.has_sustainability_certification} onCheckedChange={v => setKitchenForm({ ...kitchenForm, has_sustainability_certification: v })} />
                            </div>
                            <div className="flex items-center justify-between">
                               <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Uso de Cadeia Local FNDE</Label>
                               <Switch checked={kitchenForm.uses_local_suppliers} onCheckedChange={v => setKitchenForm({ ...kitchenForm, uses_local_suppliers: v })} />
                            </div>
                            <div className="flex items-center justify-between">
                               <Label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Processamento Agroecológico</Label>
                               <Switch checked={kitchenForm.uses_organic} onCheckedChange={v => setKitchenForm({ ...kitchenForm, uses_organic: v })} />
                            </div>
                         </div>
                         <Button onClick={() => addKitchenMutation.mutate()} disabled={addKitchenMutation.isPending} className="w-full h-16 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-premium transition-all">Formalizar Integrador</Button>
                      </div>
                   </DialogContent>
                 </Dialog>
                 
                 <Dialog open={deliveryDialog} onOpenChange={setDeliveryDialog}>
                   <DialogTrigger asChild>
                      <Button className="h-14 px-6 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg active:scale-95 transition-all w-full flex gap-2 border-none">
                         <Truck className="h-4 w-4" /> Diário de Frota
                      </Button>
                   </DialogTrigger>
                   <DialogContent className="rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden max-w-2xl flex flex-col">
                      <div className="bg-gradient-to-br from-emerald-500 to-teal-700 p-8 text-white relative">
                         <div className="flex items-center justify-between mb-4 relative z-10">
                            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                               <Truck className="h-5 w-5" />
                            </div>
                            <Badge className="bg-white/20 border-none text-white text-[9px] font-black uppercase tracking-widest">Recepção Ativa</Badge>
                         </div>
                         <DialogTitle className="text-2xl font-black tracking-tighter uppercase relative z-10">Inspeção de Chegada</DialogTitle>
                         <DialogDescription className="text-emerald-100 mt-2 text-xs relative z-10">Protocolo de recebimento, análise de qualidade e emissão de CO₂ do modal de transporte.</DialogDescription>
                         <Leaf className="absolute -right-4 -bottom-4 h-32 w-32 opacity-10" />
                      </div>

                      <div className="p-8 space-y-6 bg-[#F8F9FE] max-h-[70vh] overflow-y-auto">
                        <div className="grid grid-cols-2 gap-6">
                           <div className="space-y-2">
                              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Polo Produtor</label>
                              <Select value={deliveryForm.kitchen_id} onValueChange={v => setDeliveryForm({ ...deliveryForm, kitchen_id: v })}>
                                <SelectTrigger className="h-14 bg-white border-none rounded-xl font-bold text-xs uppercase px-4 shadow-sm"><SelectValue placeholder="Selecione Cozinha" /></SelectTrigger>
                                <SelectContent className="rounded-xl border-none shadow-premium">{kitchens.map((k: any) => <SelectItem key={k.id} value={k.id} className="font-bold text-[10px]">{k.company_name}</SelectItem>)}</SelectContent>
                              </Select>
                           </div>
                           {isSecretaria ? (
                              <div className="space-y-2">
                                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Destino Custeado</label>
                                 <Select value={deliveryForm.school_id} onValueChange={v => setDeliveryForm({ ...deliveryForm, school_id: v })}>
                                   <SelectTrigger className="h-14 bg-white border-none rounded-xl font-bold text-xs uppercase px-4 shadow-sm"><SelectValue placeholder="Selecione Unidade" /></SelectTrigger>
                                   <SelectContent className="rounded-xl border-none shadow-premium">{schools.map((s: any) => <SelectItem key={s.id} value={s.id} className="font-bold text-[10px] uppercase">{s.name}</SelectItem>)}</SelectContent>
                                 </Select>
                              </div>
                           ) : (
                              <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Operação</label>
                                <Input type="date" value={deliveryForm.delivery_date} onChange={e => setDeliveryForm({ ...deliveryForm, delivery_date: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                              </div>
                           )}
                        </div>
                        
                        {isSecretaria && (
                           <div className="grid grid-cols-2 gap-6">
                              <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Operação</label>
                                <Input type="date" value={deliveryForm.delivery_date} onChange={e => setDeliveryForm({ ...deliveryForm, delivery_date: e.target.value })} className="h-14 bg-white border-none rounded-xl font-bold text-sm px-4 shadow-sm" />
                              </div>
                           </div>
                        )}

                        <div className="grid grid-cols-4 gap-4">
                           <div className="col-span-1 space-y-2">
                              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground ml-1">Refeição</label>
                              <Select value={deliveryForm.meal_type} onValueChange={v => setDeliveryForm({ ...deliveryForm, meal_type: v })}>
                                <SelectTrigger className="h-12 bg-white border-none rounded-xl font-bold text-[10px] uppercase px-4 shadow-sm"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl border-none shadow-premium">{["Desjejum", "Lanche Manhã", "Almoço", "Lanche Tarde", "Jantar"].map(t => <SelectItem key={t} value={t} className="font-bold text-[10px] uppercase">{t}</SelectItem>)}</SelectContent>
                              </Select>
                           </div>
                           <div className="col-span-1 space-y-2">
                              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground ml-1">Pedidas</label>
                              <Input type="number" value={deliveryForm.meals_ordered} onChange={e => setDeliveryForm({ ...deliveryForm, meals_ordered: e.target.value })} className="h-12 bg-white border-none rounded-xl font-bold text-[10px] px-4 shadow-sm text-center" />
                           </div>
                           <div className="col-span-1 space-y-2">
                              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground ml-1">Reais</label>
                              <Input type="number" value={deliveryForm.meals_delivered} onChange={e => setDeliveryForm({ ...deliveryForm, meals_delivered: e.target.value })} className="h-12 bg-white border-none rounded-xl font-bold text-[10px] px-4 shadow-sm text-center border-l-2 border-emerald-500" />
                           </div>
                           <div className="col-span-1 space-y-2">
                              <label className="text-[8px] font-black uppercase tracking-widest text-muted-foreground ml-1">Perdas</label>
                              <Input type="number" value={deliveryForm.meals_wasted} onChange={e => setDeliveryForm({ ...deliveryForm, meals_wasted: e.target.value })} className="h-12 bg-white border-none rounded-xl font-bold text-[10px] px-4 shadow-sm text-center border-l-2 border-rose-500 text-rose-500" />
                           </div>
                        </div>

                        <div className="bg-emerald-50/50 p-6 rounded-[1.5rem] border border-emerald-100 shadow-sm space-y-4">
                           <h5 className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-emerald-950 mb-2">
                              <Activity className="h-4 w-4 text-emerald-500" /> Malha Logística & Emissão CO₂
                           </h5>
                           <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                 <label className="text-[9px] font-black uppercase tracking-widest text-emerald-800 ml-1">Quilometragem (Km)</label>
                                 <Input type="number" value={deliveryForm.delivery_distance_km} onChange={e => setDeliveryForm({ ...deliveryForm, delivery_distance_km: e.target.value })} className="h-10 bg-white border-none rounded-lg font-bold text-[10px] px-4 shadow-sm" />
                              </div>
                              <div className="space-y-2">
                                 <label className="text-[9px] font-black uppercase tracking-widest text-emerald-800 ml-1">Modal / Frota</label>
                                 <Select value={deliveryForm.delivery_vehicle_type} onValueChange={v => setDeliveryForm({ ...deliveryForm, delivery_vehicle_type: v })}>
                                   <SelectTrigger className="h-10 bg-white border-none rounded-lg font-bold text-[10px] px-4 shadow-sm"><SelectValue /></SelectTrigger>
                                   <SelectContent className="rounded-xl border-none shadow-premium">{Object.keys(VEHICLE_CO2).map(v => <SelectItem key={v} value={v} className="font-bold text-[10px] uppercase">{v}</SelectItem>)}</SelectContent>
                                 </Select>
                              </div>
                           </div>
                           <div className="space-y-2">
                              <label className="text-[9px] font-black uppercase tracking-widest text-emerald-800 ml-1">Acondicionamento de Carga</label>
                              <Select value={deliveryForm.packaging_type} onValueChange={v => setDeliveryForm({ ...deliveryForm, packaging_type: v })}>
                                <SelectTrigger className="h-10 bg-white border-none rounded-lg font-bold text-[10px] px-4 shadow-sm"><SelectValue /></SelectTrigger>
                                <SelectContent className="rounded-xl border-none shadow-premium">{Object.keys(PACKAGING_CO2).map(p => <SelectItem key={p} value={p} className="font-bold text-[10px] uppercase">{p}</SelectItem>)}</SelectContent>
                              </Select>
                           </div>
                        </div>

                        <div className="space-y-2">
                           <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Notas Fiscais / Comentários</label>
                           <Textarea placeholder="Registro de inconsistências..." value={deliveryForm.observations} onChange={e => setDeliveryForm({ ...deliveryForm, observations: e.target.value })} className="bg-white border-none rounded-2xl font-bold text-xs p-4 focus-visible:ring-emerald-500/20 min-h-[80px] shadow-sm" />
                        </div>
                        
                        <Button onClick={() => addDeliveryMutation.mutate()} disabled={addDeliveryMutation.isPending} className="w-full h-16 bg-emerald-500 hover:bg-emerald-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-premium transition-all mt-4">
                           Chancelar Inspeção Diária
                        </Button>
                      </div>
                   </DialogContent>
                 </Dialog>
              </>
            )}
         </div>
      </div>

      {/* KPI Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
         <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/5 relative overflow-hidden group hover:scale-[1.02] transition-transform">
            <div className="absolute right-4 bottom-4 opacity-5"><Activity className="h-20 w-20 text-indigo-500" /></div>
            <span className="text-[9px] font-black text-indigo-600 uppercase tracking-widest block mb-1">Carga Absoluta Entregue</span>
            <h4 className="text-3xl font-black tracking-tighter text-foreground">{totalMeals.toLocaleString()}</h4>
            <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-50 block mt-2">Refeições Processadas</span>
         </div>
         
         <div className={cn("bg-white p-6 rounded-[2rem] shadow-premium border relative overflow-hidden group hover:scale-[1.02] transition-transform", Number(wasteRate) > 10 ? "border-rose-500/20" : "border-primary/5")}>
            <div className="absolute right-4 bottom-4 opacity-5"><Activity className={cn("h-20 w-20", Number(wasteRate) > 10 ? "text-rose-500" : "text-emerald-500")} /></div>
            <span className={cn("text-[9px] font-black uppercase tracking-widest block mb-1", Number(wasteRate) > 10 ? "text-rose-600" : "text-emerald-600")}>Índice Desperdício Físico</span>
            <h4 className={cn("text-3xl font-black tracking-tighter", Number(wasteRate) > 10 ? "text-rose-600" : "text-foreground")}>{wasteRate}%</h4>
            <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-50 block mt-2">Padrão FAO/ONU &lt; 10%</span>
         </div>

         <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/5 relative overflow-hidden group hover:scale-[1.02] transition-transform">
            <div className="absolute right-4 bottom-4 opacity-5"><Leaf className="h-20 w-20 text-emerald-500" /></div>
            <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest block mb-1">Custo de Carbono</span>
            <h4 className="text-3xl font-black tracking-tighter text-foreground">{totalCo2.toFixed(1)} <span className="text-sm">kgCO₂</span></h4>
            <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-50 block mt-2">Emissões por Logística PNAE</span>
         </div>

         <div className="bg-white p-6 rounded-[2rem] shadow-premium border border-primary/5 relative overflow-hidden group hover:scale-[1.02] transition-transform">
            <div className="absolute right-4 bottom-4 opacity-5"><Building2 className="h-20 w-20 text-blue-500" /></div>
            <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest block mb-1">Termos Credenciados</span>
            <h4 className="text-3xl font-black tracking-tighter text-foreground">{kitchens.length} <span className="text-sm opacity-50">B2B</span></h4>
            <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-50 block mt-2">Cozinhas em Atividade</span>
         </div>
      </div>

      {deliveries.length > 0 && (
         <div className="grid lg:grid-cols-2 gap-8">
            <Card className="rounded-[2.5rem] shadow-premium border-none bg-white">
               <div className="p-8 border-b border-primary/5">
                  <h4 className="text-sm font-black uppercase tracking-widest text-indigo-950 flex items-center gap-2">
                     <PieChart className="h-4 w-4 text-indigo-500" /> Espectro de Emissões CO₂
                  </h4>
               </div>
               <CardContent className="p-8">
                  <ResponsiveContainer width="100%" height={250}>
                     <PieChart>
                        <Pie data={co2PieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={2}>
                           {co2PieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: "1rem", border: "none", boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)", fontSize: "12px", fontWeight: "bold" }} />
                        <Legend wrapperStyle={{ fontSize: "10px", fontWeight: "bold", textTransform: "uppercase" }} />
                     </PieChart>
                  </ResponsiveContainer>
               </CardContent>
            </Card>
            
            {schoolCo2Data.length > 0 && (
               <Card className="rounded-[2.5rem] shadow-premium border-none bg-white">
                  <div className="p-8 border-b border-primary/5">
                     <h4 className="text-sm font-black uppercase tracking-widest text-indigo-950 flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-emerald-500" /> Absorção de CO₂ Regional
                     </h4>
                  </div>
                  <CardContent className="p-8">
                     <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={schoolCo2Data} layout="vertical" margin={{ left: 10 }}>
                           <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                           <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: "bold", fill: "#94a3b8" }} />
                           <YAxis dataKey="name" type="category" width={100} axisLine={false} tickLine={false} tick={{ fontSize: 9, fontWeight: "bold", fill: "#475569" }} />
                           <Tooltip cursor={{ fill: "#f8fafc" }} contentStyle={{ borderRadius: "1rem", border: "none", boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)", fontSize: "12px", fontWeight: "bold" }} />
                           <Bar dataKey="co2" name="kg CO₂e" fill="#10b981" radius={[0, 10, 10, 0]} barSize={20} />
                        </BarChart>
                     </ResponsiveContainer>
                  </CardContent>
               </Card>
            )}
         </div>
      )}

      {/* Directory Grids */}
      <div className="grid lg:grid-cols-2 gap-8">
         <Card className="rounded-[2.5rem] shadow-premium border-primary/5 bg-white overflow-hidden flex flex-col">
            <div className="p-6 bg-indigo-50/50 border-b border-primary/5 flex items-center justify-between">
               <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-indigo-950">Gabinete Licitatório <span className="opacity-50 font-medium tracking-normal">(Cozinhas)</span></h4>
               <Badge className="bg-indigo-100 text-indigo-600 border-none font-black">{kitchens.length}</Badge>
            </div>
            <div className="p-0 overflow-x-auto flex-1">
               <table className="w-full text-left">
                  <thead className="bg-slate-50/50 font-black text-[9px] uppercase tracking-[0.2em] text-slate-400 border-b border-primary/5">
                     <tr>
                        <th className="px-6 py-4">Fornecedor</th>
                        <th className="px-6 py-4 text-center">Giro/Dia</th>
                        <th className="px-6 py-4 text-center">Compliance Fed.</th>
                        <th className="px-6 py-4 text-right">Governança ESG</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-primary/5 text-xs text-slate-600">
                     {kitchens.map((k: any) => (
                        <tr key={k.id} className="hover:bg-indigo-50/20 transition-colors">
                           <td className="px-6 py-4 font-black uppercase text-indigo-950 tracking-tight">{k.company_name}</td>
                           <td className="px-6 py-4 text-center font-bold">{k.meals_per_day || "—"}</td>
                           <td className="px-6 py-4 text-center">
                              <Button 
                                size="sm" 
                                variant={k.cnpj ? "ghost" : "link"} 
                                className="h-8 text-[9px] font-black uppercase tracking-widest gap-2 bg-slate-100 hover:bg-slate-200"
                                disabled={!k.cnpj}
                                onClick={async () => {
                                   if (!k.cnpj) return;
                                   toast.promise(
                                     supabase.functions.invoke("gov-supplier-check", { body: { cnpj: k.cnpj.replace(/\D/g, "") } }),
                                     {
                                       loading: "Consultando CEIS/CNEP Federais...",
                                       success: (res) => {
                                         const data = res.data;
                                         if (data.status_sanction) return "ATENÇÃO: Fornecedor com SANÇÃO FEDERAL ativa!";
                                         return "Compliance OK: Nenhuma sanção encontrada.";
                                       },
                                       error: "Erro ao consultar base federal."
                                     }
                                   );
                                }}
                              >
                                 <ShieldCheck className="h-3 w-3 text-primary" />
                                 Check Transparência
                              </Button>
                           </td>
                           <td className="px-6 py-4 text-right flex items-center justify-end gap-1">
                              {k.has_sustainability_certification ? <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 border-none px-2 py-0 h-5 text-[8px] font-black uppercase">Cert</Badge> : null}
                              {k.uses_local_suppliers ? <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-200 border-none px-2 py-0 h-5 text-[8px] font-black uppercase">Local</Badge> : null}
                              {k.uses_organic ? <Badge className="bg-green-100 text-green-700 hover:bg-green-200 border-none px-2 py-0 h-5 text-[8px] font-black uppercase">Orgânico</Badge> : null}
                              {!k.has_sustainability_certification && !k.uses_local_suppliers && !k.uses_organic && <span className="opacity-40 font-bold">—</span>}
                           </td>
                        </tr>
                     ))}
                     {kitchens.length === 0 && <tr><td colSpan={3} className="px-6 py-10 text-center uppercase tracking-widest font-black text-[10px] text-slate-300">Banco Desabitado</td></tr>}
                  </tbody>
               </table>
            </div>
         </Card>

         <Card className="rounded-[2.5rem] shadow-premium border-primary/5 bg-white overflow-hidden flex flex-col">
            <div className="p-6 bg-emerald-50/50 border-b border-primary/5 flex items-center justify-between">
               <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-950">Inspeções de Terminal <span className="opacity-50 font-medium tracking-normal">(Frota)</span></h4>
               <Badge className="bg-emerald-100 text-emerald-600 border-none font-black">{deliveries.length}</Badge>
            </div>
            <div className="p-0 overflow-x-auto flex-1">
               <table className="w-full text-left">
                  <thead className="bg-slate-50/50 font-black text-[9px] uppercase tracking-[0.2em] text-slate-400 border-b border-primary/5">
                     <tr>
                        <th className="px-6 py-4">TDR (D/Hora)</th>
                        <th className="px-6 py-4">Operação</th>
                        <th className="px-6 py-4 text-center">Recepção Real</th>
                        <th className="px-6 py-4 text-right">Pegada (CO₂)</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-primary/5 text-xs text-slate-600">
                     {deliveries.slice(0, 15).map((d: any) => (
                        <tr key={d.id} className="hover:bg-emerald-50/20 transition-colors">
                           <td className="px-6 py-4 font-black uppercase text-emerald-950/50 tracking-widest text-[10px]">
                              {format(new Date(d.delivery_date + "T12:00:00"), "dd/MM")}
                           </td>
                           <td className="px-6 py-4 font-bold max-w-[120px] truncate text-[11px] uppercase tracking-tight" title={d.outsourced_kitchens?.company_name}>
                              {d.outsourced_kitchens?.company_name || "—"}
                           </td>
                           <td className="px-6 py-4 text-center">
                              <span className="font-black text-emerald-600">{d.meals_delivered}</span>
                              {d.meals_wasted > 0 && <span className="text-[9px] text-rose-500 font-bold ml-1 block">- {d.meals_wasted}</span>}
                           </td>
                           <td className="px-6 py-4 text-right font-black text-[10px]">
                              {(d.total_co2_kg || 0).toFixed(1)} <span className="opacity-50">kg</span>
                           </td>
                        </tr>
                     ))}
                     {deliveries.length === 0 && <tr><td colSpan={4} className="px-6 py-10 text-center uppercase tracking-widest font-black text-[10px] text-slate-300">Terminal Ocioso</td></tr>}
                  </tbody>
               </table>
            </div>
         </Card>
      </div>

    </div>
  );
}
