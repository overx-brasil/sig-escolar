import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { TrendingUp, MessageSquare, Heart, Sparkles, CheckCircle2, History, Layout, Users } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, AreaChart, Area } from "recharts";
import QueryStateHandler from "@/components/QueryStateHandler";
import { logAudit } from "@/lib/auditLog";
import { format } from "date-fns";

const MOODS = [
  { value: "Muito bem", emoji: "😊", color: "bg-emerald-500", label: "Excelente" },
  { value: "Bem", emoji: "🙂", color: "bg-indigo-500", label: "Estável" },
  { value: "Neutro", emoji: "😐", color: "bg-slate-400", label: "Neutro" },
  { value: "Agitado", emoji: "😟", color: "bg-amber-500", label: "Agitado" },
  { value: "Desregulado", emoji: "🌋", color: "bg-rose-500", label: "Crise" },
];

const SUPPORTS = ["Apoio verbal", "Apoio físico", "Modelo visual", "Timer", "Pausa sensorial", "Mediador"];
const EVIDENCE_TYPES = ["Observação Direta", "Atividade Escrita", "Avaliação Formal", "Registro em Vídeo", "Foto da Produção", "Relatório Externo"];

const STATUS_COLORS: Record<string, string> = {
  não_iniciada: "bg-slate-200",
  em_andamento: "bg-blue-400",
  avançando: "bg-indigo-400",
  estagnada: "bg-amber-400",
  alcançada: "bg-emerald-400",
  reformulada: "bg-purple-400",
};

const InclusionProgressTab = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [progressDialogOpen, setProgressDialogOpen] = useState(false);
  const [progressValue, setProgressValue] = useState(50);
  const [observation, setObservation] = useState("");
  const [mood, setMood] = useState("");
  const [evidenceType, setEvidenceType] = useState("");
  const [selectedSupports, setSelectedSupports] = useState<string[]>([]);
  const [environmentNotes, setEnvironmentNotes] = useState("");

  const peisQuery = useQuery({
    queryKey: ["progress-peis"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pei_plans").select("id, student_id, status, students(full_name, disability_type, school_id, schools(name))").in("status", ["ativo", "em_revisao"]).order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const goalsQuery = useQuery({
    queryKey: ["progress-goals"],
    queryFn: async () => {
      const peiIds = (peisQuery.data || []).map((p: any) => p.id);
      if (!peiIds.length) return [];
      const { data, error } = await supabase.from("pei_goals").select("*").in("pei_id", peiIds).order("sort_order");
      if (error) throw error;
      return data || [];
    },
    enabled: (peisQuery.data || []).length > 0,
  });

  const logsQuery = useQuery({
    queryKey: ["progress-logs", selectedGoalId],
    queryFn: async () => {
      if (!selectedGoalId) return [];
      const { data, error } = await supabase.from("pei_progress_logs").select("*").eq("goal_id", selectedGoalId).order("log_date", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedGoalId,
  });

  const profilesQuery = useQuery({
    queryKey: ["progress-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("student_inclusion_profiles").select("student_id, primary_diagnosis, tea_support_level");
      if (error) throw error;
      return data || [];
    },
  });

  const profileMap = useMemo(() => new Map((profilesQuery.data || []).map((p: any) => [p.student_id, p])), [profilesQuery.data]);

  const createLogMutation = useMutation({
    mutationFn: async () => {
      if (!selectedGoalId || !observation.trim()) throw new Error("Observação obrigatória");
      const { error: logError } = await supabase.from("pei_progress_logs").insert({
        goal_id: selectedGoalId,
        progress_pct: progressValue,
        observation,
        student_mood: mood || null,
        evidence_type: evidenceType || null,
        supports_used: selectedSupports,
        environment_notes: environmentNotes || null,
        recorded_by: profile?.id,
        recorded_by_role: profile?.role,
      });
      if (logError) throw logError;

      let newStatus = "em_andamento";
      if (progressValue >= 100) newStatus = "alcançada";
      else if (progressValue >= 60) newStatus = "avançando";
      else if (progressValue > 0) newStatus = "em_andamento";
      else newStatus = "não_iniciada";

      const { error: goalError } = await supabase.from("pei_goals").update({ progress_pct: progressValue, progress_status: newStatus }).eq("id", selectedGoalId);
      if (goalError) throw goalError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["progress-goals"] });
      queryClient.invalidateQueries({ queryKey: ["progress-logs"] });
      logAudit({ action: "INSERT", table_name: "pei_progress_logs" });
      toast.success("Progresso registrado com sucesso");
      setProgressDialogOpen(false);
      resetLogForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resetLogForm = () => {
    setProgressValue(50);
    setObservation("");
    setMood("");
    setEvidenceType("");
    setSelectedSupports([]);
    setEnvironmentNotes("");
  };

  const studentGoals = useMemo(() => {
    const peis = peisQuery.data || [];
    const goals = goalsQuery.data || [];
    const map = new Map<string, { student: any; pei: any; goals: any[] }>();
    peis.forEach((pei: any) => {
      if (!map.has(pei.student_id)) {
        map.set(pei.student_id, { student: pei.students, pei, goals: [] });
      }
    });
    goals.forEach((goal: any) => {
      const pei = peis.find((p: any) => p.id === goal.pei_id);
      if (pei) {
        const entry = map.get(pei.student_id);
        if (entry) entry.goals.push(goal);
      }
    });
    return Array.from(map.values()).filter(e => e.goals.length > 0);
  }, [peisQuery.data, goalsQuery.data]);

  const logs = logsQuery.data || [];
  const chartData = logs.map((l: any) => ({ 
    date: format(new Date(l.log_date), "dd/MM"), 
    progresso: l.progress_pct || 0 
  }));

  const openProgressDialog = (goalId: string, currentPct: number) => {
    setSelectedGoalId(goalId);
    setProgressValue(currentPct || 0);
    setProgressDialogOpen(true);
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="bg-white/50 backdrop-blur-xl rounded-[3rem] p-10 border border-slate-200/50 flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-100">
            <TrendingUp className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Monitoramento de Evolução</h3>
            <p className="text-[10px] font-bold text-emerald-600/60 uppercase tracking-widest leading-none italic">Acompanhamento de Metas SMART em Tempo Real</p>
          </div>
        </div>
      </div>

      <QueryStateHandler isLoading={peisQuery.isLoading || goalsQuery.isLoading} isError={!!peisQuery.error || !!goalsQuery.error} isEmpty={studentGoals.length === 0} emptyMessage="Nenhum plano ativo com metas cadastradas">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {studentGoals.map(({ student, goals }) => {
            const inc = profileMap.get(student?.id);
            return (
              <Card key={student?.id || Math.random()} className="border-none shadow-premium bg-white/50 backdrop-blur-xl rounded-[3rem] overflow-hidden group hover:bg-white transition-all duration-500">
                <CardHeader className="p-8 pb-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0"><Users className="h-6 w-6" /></div>
                    <div className="min-w-0">
                      <CardTitle className="text-lg font-black text-slate-950 tracking-tighter uppercase truncate">{student?.full_name}</CardTitle>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{(student as any)?.schools?.name}</span>
                        <Badge variant="outline" className="rounded-full px-3 py-0.5 text-[8px] font-black uppercase tracking-widest border-indigo-100 text-indigo-600 bg-indigo-50">
                          {inc?.primary_diagnosis || student?.disability_type || "PcD"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-8 pt-4 space-y-6">
                  {goals.map((goal: any) => {
                    const isSelected = selectedGoalId === goal.id;
                    return (
                      <div key={goal.id} className={`p-6 rounded-[2.5rem] border transition-all duration-500 ${isSelected ? "bg-slate-950 border-slate-900 text-white shadow-2xl" : "bg-white border-slate-50 shadow-sm"}`}>
                        <div className="flex items-center justify-between mb-4">
                           <Badge className={`rounded-full px-3 py-0.5 text-[7px] font-black uppercase tracking-widest border-none ${isSelected ? "bg-white/10 text-white" : "bg-indigo-50 text-indigo-600"}`}>{goal.area}</Badge>
                           <div className="flex items-center gap-2">
                              <div className={`h-1.5 w-1.5 rounded-full ${STATUS_COLORS[goal.progress_status] || "bg-slate-200"}`} />
                              <span className={`text-[8px] font-black uppercase tracking-widest ${isSelected ? "text-slate-400" : "text-slate-400"}`}>{goal.progress_status?.replace("_", " ")}</span>
                           </div>
                        </div>
                        <p className={`text-sm font-bold mb-6 leading-tight ${isSelected ? "text-white" : "text-slate-900"}`}>{goal.goal_description}</p>
                        
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                             <span className={`text-[9px] font-black uppercase tracking-widest ${isSelected ? "text-slate-500" : "text-slate-400"}`}>Progresso Consolidado</span>
                             <span className="text-xs font-black">{goal.progress_pct || 0}%</span>
                          </div>
                          <Progress value={goal.progress_pct || 0} className={`h-2 ${isSelected ? "bg-white/5" : "bg-slate-50"}`} />
                          
                          <div className="flex gap-3 pt-2">
                            <Button size="sm" onClick={() => openProgressDialog(goal.id, goal.progress_pct || 0)} className={`flex-1 h-10 rounded-xl font-black text-[9px] uppercase tracking-widest shadow-lg transition-all active:scale-95 ${isSelected ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-900/20" : "bg-slate-950 hover:bg-slate-800 text-white shadow-slate-200"}`}>
                              <MessageSquare className="h-3 w-3 mr-2" /> Registrar
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setSelectedGoalId(isSelected ? null : goal.id)} className={`flex-1 h-10 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all ${isSelected ? "bg-white/5 text-white hover:bg-white/10" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}>
                              <History className="h-3 w-3 mr-2" /> {isSelected ? "Fechar" : "Histórico"}
                            </Button>
                          </div>
                        </div>

                        {/* History Visualization */}
                        {isSelected && logs.length > 0 && (
                          <div className="mt-8 pt-8 border-t border-white/5 space-y-6 animate-in slide-in-from-top-4 duration-500">
                             {chartData.length > 1 && (
                               <div className="h-[150px] w-full">
                                  <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData}>
                                      <defs>
                                        <linearGradient id="colorProg" x1="0" y1="0" x2="0" y2="1">
                                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                        </linearGradient>
                                      </defs>
                                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                      <XAxis dataKey="date" hide />
                                      <YAxis hide domain={[0, 100]} />
                                      <RechartsTooltip 
                                        contentStyle={{ backgroundColor: "#0f172a", border: "none", borderRadius: "12px", color: "#fff", fontSize: "10px" }}
                                        itemStyle={{ color: "#10b981", fontWeight: "bold" }}
                                      />
                                      <Area type="monotone" dataKey="progresso" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorProg)" dot={{ r: 4, fill: "#10b981", strokeWidth: 0 }} />
                                    </AreaChart>
                                  </ResponsiveContainer>
                               </div>
                             )}
                             
                             <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                {logs.slice().reverse().map((log: any) => {
                                  const m = MOODS.find(mood => mood.value === log.student_mood);
                                  return (
                                    <div key={log.id} className="p-5 rounded-3xl bg-white/5 border border-white/5 space-y-3 relative group/log transition-all hover:bg-white/10">
                                       <div className="flex items-center justify-between">
                                          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{format(new Date(log.log_date), "dd MMM yyyy")}</span>
                                          <Badge className="bg-emerald-500/20 text-emerald-400 border-none text-[8px] font-black">{log.progress_pct}%</Badge>
                                       </div>
                                       <p className="text-xs text-slate-300 font-medium leading-relaxed italic">"{log.observation}"</p>
                                       <div className="flex items-center gap-4 pt-2">
                                          {m && (
                                            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/5">
                                              <span className="text-sm">{m.emoji}</span>
                                              <span className="text-[7px] font-black uppercase tracking-widest text-slate-400">{m.label}</span>
                                            </div>
                                          )}
                                          {(log.supports_used || []).length > 0 && (
                                            <div className="flex items-center gap-1 text-slate-500">
                                              <Heart className="h-3 w-3" />
                                              <span className="text-[7px] font-black uppercase tracking-widest">{(log.supports_used as string[]).length} Apoios</span>
                                            </div>
                                          )}
                                       </div>
                                    </div>
                                  );
                                })}
                             </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </QueryStateHandler>

      {/* Modern Progress Dialog */}
      <Dialog open={progressDialogOpen} onOpenChange={setProgressDialogOpen}>
        <DialogContent className="max-w-2xl rounded-[3rem] border-none shadow-2xl bg-white/95 backdrop-blur-2xl p-0 overflow-hidden">
          <div className="p-10 space-y-8">
            <DialogHeader>
               <div className="flex items-center gap-4 mb-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-100"><TrendingUp className="h-6 w-6" /></div>
                  <div className="space-y-0.5">
                     <DialogTitle className="text-2xl font-black text-slate-950 tracking-tighter uppercase leading-none">Registrar Evolução</DialogTitle>
                     <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">Documentação técnica do progresso pedagógico</p>
                  </div>
               </div>
            </DialogHeader>

            <div className="space-y-8">
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-2">
                   <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Percentual de Alcance da Meta</Label>
                   <span className="text-2xl font-black text-emerald-600">{progressValue}%</span>
                </div>
                <Slider value={[progressValue]} onValueChange={v => setProgressValue(v[0])} max={100} step={5} className="mt-2" />
              </div>

              <div className="space-y-2">
                 <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Observação Pedagógica *</Label>
                 <Textarea value={observation} onChange={e => setObservation(e.target.value)} rows={4} className="rounded-[2rem] border-slate-100 bg-slate-50 focus-visible:ring-emerald-500/20 italic text-sm" placeholder="Descreva as evidências observadas e o comportamento do aluno durante a atividade..." />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Disposição / Humor</Label>
                  <div className="flex gap-3 mt-1">
                    {MOODS.map(m => (
                      <button 
                        key={m.value} 
                        onClick={() => setMood(m.value)} 
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl transition-all ${mood === m.value ? `${m.color} text-white shadow-lg scale-110` : "bg-slate-50 text-slate-300 hover:bg-slate-100"}`} 
                        title={m.value}
                      >
                        {m.emoji}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tipo de Evidência</Label>
                  <Select value={evidenceType} onValueChange={setEvidenceType}>
                    <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-premium">{EVIDENCE_TYPES.map(t => <SelectItem key={t} value={t} className="text-xs font-bold uppercase">{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Apoios e Mediações Utilizadas</Label>
                <div className="flex flex-wrap gap-2">
                  {SUPPORTS.map(s => (
                    <Badge key={s} variant={selectedSupports.includes(s) ? "default" : "outline"} className={`cursor-pointer rounded-xl px-4 py-1.5 text-[9px] font-bold uppercase tracking-widest transition-all ${selectedSupports.includes(s) ? "bg-indigo-600 border-none shadow-lg shadow-indigo-100" : "border-slate-100 hover:bg-slate-50 text-slate-400"}`} onClick={() => setSelectedSupports(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s])}>
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-6">
               <Button variant="ghost" onClick={() => setProgressDialogOpen(false)} className="h-14 rounded-2xl flex-1 text-slate-400 font-black text-[10px] uppercase tracking-widest">Cancelar</Button>
               <Button className="h-14 rounded-2xl flex-[2] bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase tracking-widest shadow-xl shadow-emerald-100 transition-all active:scale-95" disabled={!observation.trim() || createLogMutation.isPending} onClick={() => createLogMutation.mutate()}>
                 {createLogMutation.isPending ? "Processando..." : "Registrar Progresso"} <CheckCircle2 className="h-4 w-4 ml-2" />
               </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InclusionProgressTab;
