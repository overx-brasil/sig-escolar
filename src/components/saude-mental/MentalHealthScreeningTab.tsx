import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Search, Plus, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import { logAudit } from "@/lib/auditLog";
import { cn } from "@/lib/utils";

const CHECKLIST_ITEMS = [
  { key: "anxiety_signs", label: "Sinais de ansiedade", icon: "😰", severity: "moderate" },
  { key: "depression_signs", label: "Sinais de depressão", icon: "😔", severity: "high" },
  { key: "self_harm_signs", label: "Automutilação", icon: "⚠️", severity: "critical" },
  { key: "suicidal_ideation", label: "Ideação suicida", icon: "🚨", severity: "critical" },
  { key: "bullying_victim", label: "Vítima de bullying", icon: "😢", severity: "high" },
  { key: "bullying_aggressor", label: "Agressor de bullying", icon: "😠", severity: "moderate" },
  { key: "social_isolation", label: "Isolamento social", icon: "🏠", severity: "moderate" },
  { key: "sleep_issues", label: "Problemas de sono", icon: "😴", severity: "low" },
  { key: "appetite_changes", label: "Alterações de apetite", icon: "🍽️", severity: "low" },
  { key: "academic_decline", label: "Declínio acadêmico", icon: "📉", severity: "moderate" },
  { key: "family_conflict", label: "Conflito familiar", icon: "👨‍👩‍👧", severity: "moderate" },
  { key: "substance_use", label: "Uso de substâncias", icon: "🚫", severity: "critical" },
] as const;

const RISK_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  baixo: { label: "Baixo", variant: "secondary" },
  moderado: { label: "Moderado", variant: "outline" },
  alto: { label: "Alto", variant: "default" },
  critico: { label: "Crítico", variant: "destructive" },
};

const RISK_COLORS: Record<string, string> = {
  baixo: "bg-green-500",
  moderado: "bg-yellow-500",
  alto: "bg-orange-500",
  critico: "bg-red-500",
};

function calculateRisk(signals: Record<string, boolean>): string {
  const count = CHECKLIST_ITEMS.filter((item) => signals[item.key]).length;
  if (count >= 8 || signals.suicidal_ideation) return "critico";
  if (count >= 5) return "alto";
  if (count >= 3) return "moderado";
  return "baixo";
}

export function MentalHealthScreeningTab() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  // Form state
  const [formSchoolId, setFormSchoolId] = useState("");
  const [formStudentId, setFormStudentId] = useState("");
  const [formObservations, setFormObservations] = useState("");
  const [formSignals, setFormSignals] = useState<Record<string, boolean>>({});

  const computedRisk = calculateRisk(formSignals);
  const signalCount = CHECKLIST_ITEMS.filter((item) => formSignals[item.key]).length;
  const riskProgress = Math.min((signalCount / 12) * 100, 100);

  const { data: schools } = useQuery({
    queryKey: ["schools-select"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").order("name");
      return data || [];
    },
  });

  const { data: students } = useQuery({
    queryKey: ["students-select", formSchoolId],
    queryFn: async () => {
      let q = supabase.from("students").select("id, full_name, school_id").eq("is_active", true).order("full_name");
      if (formSchoolId) q = q.eq("school_id", formSchoolId);
      const { data } = await q.limit(500);
      return data || [];
    },
    enabled: true,
  });

  const { data: screenings } = useQuery({
    queryKey: ["mental-health-screenings-list"],
    queryFn: async () => {
      const { data } = await supabase
        .from("mental_health_screenings")
        .select("*, students(full_name), schools(name)")
        .order("screening_date", { ascending: false });
      return data || [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const needsReferral = computedRisk === "critico" || computedRisk === "alto";
      const payload: Record<string, any> = {
        student_id: formStudentId,
        school_id: formSchoolId,
        risk_level: computedRisk,
        observations: formObservations || null,
        referral_needed: needsReferral,
        academic_year: new Date().getFullYear(),
      };
      CHECKLIST_ITEMS.forEach((item) => {
        payload[item.key] = !!formSignals[item.key];
      });
      const { data, error } = await supabase.from("mental_health_screenings").insert(payload as any).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["mental-health-screenings-list"] });
      queryClient.invalidateQueries({ queryKey: ["mental-health-screenings-dash"] });
      logAudit({ table_name: "mental_health_screenings", action: "INSERT", record_id: data.id, module: "saude-mental", new_values: data });
      toast.success("Triagem registrada com sucesso!");
      resetForm();
      setDialogOpen(false);
    },
    onError: () => {
      toast.error("Erro ao registrar triagem");
    },
  });

  const resetForm = () => {
    setFormSchoolId("");
    setFormStudentId("");
    setFormObservations("");
    setFormSignals({});
  };

  const filtered = screenings?.filter((s: any) =>
    !search || s.students?.full_name?.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const countSigns = (s: any) => CHECKLIST_ITEMS.filter((item) => s[item.key]).length;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-4 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row justify-between gap-6">
            <div className="space-y-1">
              <CardTitle className="text-xl font-black text-slate-950 tracking-tighter uppercase">Protocolo Socioemocional</CardTitle>
              <p className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none italic">Triagem Preventiva e Acompanhamento</p>
            </div>
            <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-widest px-8 shadow-xl shadow-indigo-100 transition-all active:scale-95">
                  <Plus className="h-5 w-5 mr-2" /> Nova Triagem
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-[2.5rem] border-none shadow-2xl bg-white/95 backdrop-blur-2xl">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-black text-slate-950 tracking-tighter uppercase">Registrar Triagem</DialogTitle>
                  <p className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none italic">Preencha os indicadores observados no aluno</p>
                </DialogHeader>
                <div className="space-y-8 py-6">
                  {/* School + Student selects */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Unidade Escolar *</Label>
                      <Select value={formSchoolId} onValueChange={(v) => { setFormSchoolId(v); setFormStudentId(""); }}>
                        <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50 focus:ring-indigo-500/20"><SelectValue placeholder="Selecionar escola" /></SelectTrigger>
                        <SelectContent className="rounded-xl border-none shadow-premium">
                          {schools?.map((s) => (
                            <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Aluno *</Label>
                      <Select value={formStudentId} onValueChange={setFormStudentId} disabled={!formSchoolId}>
                        <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50 focus:ring-indigo-500/20"><SelectValue placeholder="Selecionar aluno" /></SelectTrigger>
                        <SelectContent className="rounded-xl border-none shadow-premium">
                          {students?.filter((st) => st.school_id === formSchoolId).map((st) => (
                            <SelectItem key={st.id} value={st.id} className="text-xs font-bold uppercase">{st.full_name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Risk indicator */}
                  <div className="rounded-[2rem] bg-slate-50 p-6 space-y-4 border border-slate-100 shadow-inner">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Análise de Risco Preliminar</span>
                        <p className="text-xs font-bold text-slate-950 uppercase">{signalCount} de 12 sinais ativos</p>
                      </div>
                      <Badge className={cn("rounded-xl px-6 h-10 text-[10px] font-black uppercase tracking-widest border-none shadow-md", 
                        computedRisk === "critico" ? "bg-rose-500 text-white" : 
                        computedRisk === "alto" ? "bg-amber-500 text-white" : 
                        computedRisk === "moderado" ? "bg-blue-500 text-white" : "bg-emerald-500 text-white")}>
                        {RISK_BADGE[computedRisk]?.label || "Baixo"}
                      </Badge>
                    </div>
                    <div className="h-3 w-full bg-white rounded-full overflow-hidden shadow-inner">
                       <Progress value={riskProgress} className={cn("h-full transition-all duration-1000", RISK_COLORS[computedRisk])} />
                    </div>
                  </div>

                  {/* Checklist */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CHECKLIST_ITEMS.map((item) => (
                      <div
                        key={item.key}
                        className={cn("p-4 rounded-2xl border flex items-center gap-4 cursor-pointer transition-all hover:scale-[1.02] active:scale-95 group",
                          formSignals[item.key]
                            ? item.severity === "critical" ? "border-rose-200 bg-rose-50 shadow-rose-100/50 shadow-lg"
                            : item.severity === "high" ? "border-amber-200 bg-amber-50 shadow-amber-100/50 shadow-lg"
                            : "border-indigo-200 bg-indigo-50 shadow-indigo-100/50 shadow-lg"
                            : "border-slate-100 bg-white hover:border-indigo-100 hover:bg-indigo-50/10"
                        )}
                        onClick={() => setFormSignals((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                      >
                        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-sm bg-white transition-transform group-hover:rotate-12", formSignals[item.key] && "shadow-inner")}>
                          {item.icon}
                        </div>
                        <div className="flex-1 space-y-0.5">
                          <p className="text-xs font-black text-slate-950 uppercase tracking-tight">{item.label}</p>
                          <p className={cn("text-[8px] font-black uppercase tracking-widest opacity-60 italic", 
                            item.severity === "critical" ? "text-rose-600" : item.severity === "high" ? "text-amber-600" : "text-indigo-600")}>
                            {item.severity === "critical" ? "Crítico" : item.severity === "high" ? "Alto" : item.severity === "moderate" ? "Moderado" : "Monitoramento"}
                          </p>
                        </div>
                        <Switch checked={!!formSignals[item.key]} onCheckedChange={(v) => setFormSignals((prev) => ({ ...prev, [item.key]: v }))} className="data-[state=checked]:bg-indigo-600" />
                      </div>
                    ))}
                  </div>

                  {/* Observations */}
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Memorial Descritivo / Observações</Label>
                    <Textarea
                      value={formObservations}
                      onChange={(e) => setFormObservations(e.target.value)}
                      placeholder="Descreva o contexto da triagem, comportamentos observados..."
                      className="rounded-[1.5rem] bg-slate-50 border-slate-100 focus:ring-indigo-500/20 text-xs italic font-medium p-6"
                      rows={4}
                    />
                  </div>

                  {computedRisk === "critico" && (
                    <div className="bg-rose-600 rounded-[1.5rem] p-6 flex items-center gap-5 shadow-xl shadow-rose-100">
                      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center text-white shrink-0">
                        <AlertTriangle className="h-6 w-6" />
                      </div>
                      <span className="text-xs text-white font-black uppercase tracking-widest leading-relaxed">Alerta de Risco Crítico: Um encaminhamento urgente será gerado automaticamente após salvar.</span>
                    </div>
                  )}
                </div>
                <DialogFooter className="bg-slate-50/50 p-10 -mx-6 -mb-6 border-t border-slate-100 gap-4">
                  <Button variant="ghost" onClick={() => setDialogOpen(false)} className="h-12 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-400">Cancelar</Button>
                  <Button
                    className="h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-widest px-10 shadow-lg shadow-indigo-100"
                    onClick={() => createMutation.mutate()}
                    disabled={!formStudentId || !formSchoolId || createMutation.isPending}
                  >
                    {createMutation.isPending ? "Salvando Protocolo..." : "Salvar Triagem"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          <div className="flex items-center gap-4 text-[9px] font-black uppercase tracking-widest mt-6">
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Baixo</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-500" /> Moderado</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" /> Alto</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500" /> Crítico</span>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-4 italic opacity-60">
            * O motor de risco utiliza o protocolo de vigilância socioemocional municipal conforme Lei 13.935/2019.
          </p>
        </CardContent>
      </Card>

      <Card className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[2.5rem] p-6 group hover:bg-white transition-all overflow-hidden relative border border-primary/5">
        <CardHeader className="pb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <div className="space-y-1">
              <CardTitle className="text-xl font-black text-slate-950 tracking-tighter uppercase">Histórico de Atendimentos</CardTitle>
              <p className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none italic">Triagens Recentes e Encaminhamentos</p>
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-indigo-300" />
              <Input placeholder="Buscar por nome do aluno..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-12 h-14 rounded-2xl border-slate-100 bg-white/70 backdrop-blur-sm focus:ring-indigo-500/20 text-xs font-bold uppercase" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-none hover:bg-transparent">
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pb-6">Aluno</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pb-6">Unidade Escolar</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pb-6">Data</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pb-6">Score</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pb-6">Status Risco</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pb-6">Encaminhado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.slice(0, 50).map((s: any) => {
                  const risk = RISK_BADGE[s.risk_level] || RISK_BADGE.baixo;
                  return (
                    <TableRow key={s.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors group">
                      <TableCell className="py-6">
                         <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-black text-xs">
                               {s.students?.full_name?.charAt(0)}
                            </div>
                            <span className="font-black text-slate-950 text-xs uppercase tracking-tight">{s.students?.full_name || "—"}</span>
                         </div>
                      </TableCell>
                      <TableCell className="text-[10px] font-bold text-slate-400 uppercase">{s.schools?.name || "—"}</TableCell>
                      <TableCell className="text-[10px] font-black text-slate-900">{format(new Date(s.screening_date), "dd/MM/yyyy")}</TableCell>
                      <TableCell>
                         <Badge variant="outline" className="rounded-lg border-indigo-100 text-indigo-600 text-[10px] font-black py-1 px-3">
                            {countSigns(s)}/12 Sinais
                         </Badge>
                      </TableCell>
                      <TableCell>
                         <Badge className={cn("rounded-lg px-4 py-1 text-[9px] font-black uppercase tracking-widest border-none shadow-sm",
                           s.risk_level === "critico" ? "bg-rose-500 text-white" : 
                           s.risk_level === "alto" ? "bg-amber-500 text-white" : 
                           s.risk_level === "moderado" ? "bg-blue-500 text-white" : "bg-emerald-500 text-white")}>
                           {risk.label}
                         </Badge>
                      </TableCell>
                      <TableCell>
                        {s.referral_needed ? (
                          <div className="flex items-center gap-2 text-indigo-600 animate-pulse">
                             <CheckCircle2 className="h-4 w-4" />
                             <span className="text-[10px] font-black uppercase tracking-widest">Ativo</span>
                          </div>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">N/A</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
