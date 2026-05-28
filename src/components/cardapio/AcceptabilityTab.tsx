import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Smile, Meh, Frown, Heart, Star, Sparkles, Activity, ClipboardList, Target, TrendingUp, GraduationCap } from "lucide-react";
import { format } from "date-fns";

import { logAudit } from "@/lib/auditLog";
import { cn } from "@/lib/utils";

interface AcceptabilityTabProps {
  schoolId: string | undefined;
  canManage: boolean;
  queryClient: any;
  userId: string | undefined;
}

const EMOJI_LABELS: Record<string, { label: string; icon: any; color: string }> = {
  adorei: { label: "Adorei", icon: Heart, color: "text-rose-500 bg-rose-50" },
  gostei: { label: "Gostei", icon: Smile, color: "text-emerald-500 bg-emerald-50" },
  indiferente: { label: "Tanto faz", icon: Meh, color: "text-amber-500 bg-amber-50" },
  nao_gostei: { label: "Não gostei", icon: Frown, color: "text-orange-500 bg-orange-50" },
  detestei: { label: "Detestei", icon: Star, color: "text-slate-500 bg-slate-50" },
};

export default function AcceptabilityTab({ schoolId, canManage, queryClient, userId }: AcceptabilityTabProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ preparation_name: "", test_date: format(new Date(), "yyyy-MM-dd"), adorei: 0, gostei: 0, indiferente: 0, nao_gostei: 0, detestei: 0 });

  const { data: tests = [] } = useQuery({
    queryKey: ["meal-acceptability", schoolId],
    queryFn: async () => {
      if (!schoolId) return [];
      const { data, error } = await (supabase as any).from("meal_acceptability_tests").select("*").eq("school_id", schoolId).order("test_date", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!schoolId,
  });

  const calcIndex = (data = form) => {
    const total = data.adorei + data.gostei + data.indiferente + data.nao_gostei + data.detestei;
    if (total === 0) return 0;
    return ((data.adorei + data.gostei) / total) * 100;
  };

  const addTest = useMutation({
    mutationFn: async () => {
      if (!schoolId) throw new Error("Selecione uma escola primeiro.");
      if (!form.preparation_name.trim()) throw new Error("O nome da preparação técnica é obrigatório.");
      const idx = calcIndex();
      const { error } = await (supabase as any).from("meal_acceptability_tests").insert({
        school_id: schoolId,
        preparation_name: form.preparation_name,
        test_date: form.test_date,
        adorei: form.adorei,
        gostei: form.gostei,
        indiferente: form.indiferente,
        nao_gostei: form.nao_gostei,
        detestei: form.detestei,
        acceptance_index: idx.toFixed(1),
        status: idx >= 85 ? "Aceito" : "Não aceito",
        created_by: userId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meal-acceptability"] });
      logAudit({ action: "INSERT", table_name: "meal_acceptability_tests", module: "cardapio", new_values: { preparation_name: form.preparation_name } });
      setDialogOpen(false);
      setForm({ preparation_name: "", test_date: format(new Date(), "yyyy-MM-dd"), adorei: 0, gostei: 0, indiferente: 0, nao_gostei: 0, detestei: 0 });
      toast.success("Teste de aceitabilidade protocolado.");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao registrar auditoria nutricional"),
  });

  const currentIdx = calcIndex();
  const averageIdx = tests.length > 0 ? tests.reduce((acc, t) => acc + Number(t.acceptance_index), 0) / tests.length : 0;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
         <div className="lg:col-span-8 bg-white/50 backdrop-blur-xl p-8 rounded-[2.5rem] border border-primary/5 shadow-premium flex flex-col md:flex-row items-center gap-8">
            <div className="w-24 h-24 rounded-[2rem] bg-indigo-600 flex items-center justify-center text-white shadow-lg shrink-0 overflow-hidden relative group">
               <TrendingUp className="h-10 w-10 relative z-10 group-hover:scale-110 transition-transform" />
               <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 opacity-50" />
            </div>
            <div className="flex-1 text-center md:text-left">
               <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                  <Badge className="bg-indigo-100 text-indigo-600 border-none px-3 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest">Dashboard de Aceitação</Badge>
                  <Activity className="h-3 w-3 text-indigo-400 animate-pulse" />
               </div>
               <h3 className="text-3xl font-black text-foreground tracking-tighter uppercase leading-none mb-3">Termômetro de <br /> <span className="text-indigo-600">Aceitabilidade</span></h3>
               <p className="text-xs text-muted-foreground font-medium max-w-sm">Métricas de satisfação baseadas no Art. 19 da Resolução CD/FNDE nº 06/2020 para monitoramento do PNAE.</p>
            </div>
            {canManage && (
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="h-16 px-10 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[1.8rem] font-black text-xs uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all gap-3 border-none flex-shrink-0">
                    <Plus className="h-5 w-5" /> Iniciar Teste
                  </Button>
                </DialogTrigger>
                <DialogContent className="rounded-[2.5rem] border-none shadow-2xl p-0 overflow-hidden max-w-[550px]">
                   <div className="bg-gradient-to-br from-indigo-600 to-purple-600 p-8 text-white relative">
                      <div className="flex items-center gap-3 mb-4">
                         <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                            <Target className="h-5 w-5" />
                         </div>
                         <Badge className="bg-white/20 border-none text-white text-[9px] font-black uppercase tracking-widest">Protocolo Técnico</Badge>
                      </div>
                      <DialogTitle className="text-3xl font-black tracking-tighter uppercase leading-none">Novo Registro de <br /> Aceitabilidade</DialogTitle>
                      <Sparkles className="absolute -right-4 -top-4 h-32 w-32 opacity-10 rotate-12" />
                   </div>

                   <div className="p-8 space-y-6 bg-white">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="space-y-2">
                           <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Preparação Alimentar</label>
                           <Input placeholder="Ex: Galinhada com legumes" value={form.preparation_name} onChange={e => setForm(f => ({ ...f, preparation_name: e.target.value }))} className="h-12 bg-slate-50 border-none rounded-xl font-bold text-xs uppercase tracking-wider px-4 focus-visible:ring-indigo-600/20" />
                         </div>
                         <div className="space-y-2">
                           <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Data do Teste</label>
                           <Input type="date" value={form.test_date} onChange={e => setForm(f => ({ ...f, test_date: e.target.value }))} className="h-12 bg-slate-50 border-none rounded-xl font-bold text-xs uppercase tracking-wider px-4 focus-visible:ring-indigo-600/20" />
                         </div>
                      </div>

                      <div className="space-y-3">
                         <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Escala Hedônica de Satisfação</label>
                         <div className="grid grid-cols-5 gap-3">
                           {Object.entries(EMOJI_LABELS).map(([key, { label, icon: Icon, color }]) => (
                             <div key={key} className="flex flex-col items-center gap-2">
                               <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner", color)}>
                                 <Icon className="h-6 w-6" />
                               </div>
                               <span className="text-[8px] font-black uppercase tracking-tight text-center">{label}</span>
                               <Input 
                                  type="number" 
                                  min={0} 
                                  className="h-10 text-center font-bold bg-slate-50 border-none rounded-lg text-xs" 
                                  value={(form as any)[key]} 
                                  onChange={e => setForm(f => ({ ...f, [key]: parseInt(e.target.value) || 0 }))} 
                               />
                             </div>
                           ))}
                         </div>
                      </div>

                      <div className="p-6 rounded-3xl bg-indigo-50/50 border border-indigo-100 flex items-center gap-6 justify-between">
                         <div className="space-y-1">
                            <p className="text-[9px] font-black text-indigo-600/60 uppercase tracking-widest leading-none">Resultado Parcial</p>
                            <h4 className={cn("text-3xl font-black tracking-tighter uppercase", currentIdx >= 85 ? "text-emerald-600" : "text-rose-600")}>
                               {currentIdx.toFixed(1)}%
                            </h4>
                         </div>
                         <Badge className={cn("rounded-full px-5 py-1.5 text-[9px] font-black uppercase tracking-widest border-none", currentIdx >= 85 ? "bg-emerald-500 text-white shadow-emerald-200" : "bg-rose-500 text-white shadow-rose-200")}>
                            {currentIdx >= 85 ? "✓ Aprovado" : "✗ Reavaliar"}
                         </Badge>
                      </div>

                      <Button onClick={() => addTest.mutate()} disabled={!form.preparation_name || addTest.isPending} className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all mt-4">
                         Confirmar Protocolo de Aceitabilidade
                      </Button>
                   </div>
                </DialogContent>
              </Dialog>
            )}
         </div>

         <div className="lg:col-span-4 bg-white p-8 rounded-[2.5rem] border border-primary/5 shadow-premium flex flex-col justify-center items-center text-center relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
               <Heart className="h-24 w-24 text-rose-500" />
            </div>
            <span className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] mb-2 leading-none">Média da Rede</span>
            <div className="flex items-end gap-1 mb-1">
               <h2 className="text-5xl font-black tracking-tighter text-foreground leading-none">{averageIdx.toFixed(1)}</h2>
               <span className="text-xl font-black text-indigo-600/40">%</span>
            </div>
            <p className="text-[11px] font-black text-muted-foreground uppercase tracking-widest opacity-60">Aceitação Global Escolar</p>
            <div className="mt-6 w-full max-w-[200px] h-2 bg-slate-100 rounded-full overflow-hidden">
               <div className="h-full bg-indigo-600 rounded-full shadow-lg" style={{ width: `${averageIdx}%` }} />
            </div>
         </div>
      </div>

      <div className="bg-white/50 backdrop-blur-xl rounded-[2.5rem] border border-primary/5 shadow-premium overflow-hidden">
         <div className="p-8 border-b border-primary/5 flex items-center justify-between">
            <div className="flex items-center gap-4">
               <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
                  <ClipboardList className="h-5 w-5" />
               </div>
               <div>
                  <h4 className="text-sm font-black text-foreground uppercase tracking-widest">Histórico de Auditorias</h4>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase opacity-50 tracking-wider">Últimas 10 preparações avaliadas</p>
               </div>
            </div>
            <Badge variant="outline" className="border-primary/10 text-primary/60 rounded-full h-8 px-4 text-[9px] font-black uppercase tracking-widest bg-white/40">Visualização PNAE</Badge>
         </div>

         <div className="overflow-x-auto">
           <Table>
             <TableHeader className="bg-slate-50/50">
               <TableRow className="border-none hover:bg-transparent">
                 <TableHead className="h-14 px-8 text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Preparação Nutricional</TableHead>
                 <TableHead className="h-14 text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Execução</TableHead>
                 <TableHead className="h-14 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">😍</TableHead>
                 <TableHead className="h-14 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">😊</TableHead>
                 <TableHead className="h-14 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">😐</TableHead>
                 <TableHead className="h-14 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">😕</TableHead>
                 <TableHead className="h-14 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">😞</TableHead>
                 <TableHead className="h-14 text-center text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Índice</TableHead>
                 <TableHead className="h-14 px-8 text-right text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Status</TableHead>
               </TableRow>
             </TableHeader>
             <TableBody>
               {tests.map((t: any) => (
                 <TableRow key={t.id} className="border-primary/5 hover:bg-slate-50/50 transition-colors group">
                   <TableCell className="h-20 px-8">
                     <div className="flex flex-col">
                        <span className="text-xs font-black text-indigo-950 uppercase tracking-tight">{t.preparation_name}</span>
                        <span className="text-[9px] font-bold text-muted-foreground uppercase opacity-40">Técnico/Operacional</span>
                     </div>
                   </TableCell>
                   <TableCell className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                     {format(new Date(t.test_date), "dd.MM.yy")}
                   </TableCell>
                   <TableCell className="text-center text-[11px] font-black text-rose-500">{t.adorei}</TableCell>
                   <TableCell className="text-center text-[11px] font-black text-emerald-500">{t.gostei}</TableCell>
                   <TableCell className="text-center text-[11px] font-black text-amber-500">{t.indiferente}</TableCell>
                   <TableCell className="text-center text-[11px] font-black text-orange-500">{t.nao_gostei}</TableCell>
                   <TableCell className="text-center text-[11px] font-black text-slate-400">{t.detestei}</TableCell>
                   <TableCell className="text-center">
                     <div className="flex flex-col items-center">
                        <span className={cn("text-sm font-black tracking-tighter leading-none", Number(t.acceptance_index) >= 85 ? "text-emerald-600" : "text-rose-600")}>
                           {Number(t.acceptance_index).toFixed(1)}%
                        </span>
                        <div className="w-12 h-1 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                           <div className={cn("h-full", Number(t.acceptance_index) >= 85 ? "bg-emerald-500" : "bg-rose-500")} style={{ width: `${t.acceptance_index}%` }} />
                        </div>
                     </div>
                   </TableCell>
                   <TableCell className="px-8 text-right">
                     <Badge className={cn(
                        "rounded-full px-4 py-1 text-[8px] font-black uppercase tracking-widest border-none shadow-sm",
                        t.status === "Aceito" ? "bg-emerald-500/10 text-emerald-600 shadow-emerald-100/50" : "bg-rose-500/10 text-rose-600 shadow-rose-100/50"
                     )}>{t.status === "Aceito" ? "✓ Aprovado" : "✗ Rejeitado"}</Badge>
                   </TableCell>
                 </TableRow>
               ))}
               {tests.length === 0 && (
                 <TableRow><TableCell colSpan={9} className="h-40 text-center text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-30">Nenhum teste de aceitabilidade registrado</TableCell></TableRow>
               )}
             </TableBody>
           </Table>
         </div>
      </div>

      <div className="p-8 rounded-[2.5rem] bg-amber-500/5 border border-amber-500/10 flex flex-col md:flex-row items-center gap-6 group hover:bg-amber-500/10 transition-colors duration-500">
         <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-amber-600 shadow-premium shrink-0 group-hover:rotate-12 transition-transform">
            <GraduationCap className="h-7 w-7" />
         </div>
         <div className="text-center md:text-left flex-1">
            <h5 className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-900 leading-none">Educação Alimentar & Nutricional (EAN)</h5>
            <p className="text-xs text-amber-900/60 font-medium mt-2 leading-relaxed max-w-2xl">
               A ferramenta de aceitabilidade apoia a introdução de novos grupos alimentares. Preparações com índice inferior a 85% devem passar por readequação técnica conforme diretrizes do CECANE.
            </p>
         </div>
         <Badge className="ml-auto bg-amber-500 text-white border-none rounded-full h-8 px-5 text-[10px] font-black uppercase tracking-widest hidden md:flex shadow-lg shadow-amber-200">Vigilância Ativa</Badge>
      </div>
    </div>
  );
}
