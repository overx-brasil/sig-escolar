import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Plus, BookOpen, Calendar, ClipboardList, Search } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import QueryStateHandler from "@/components/QueryStateHandler";

const SESSION_TYPES = [
  "Atendimento individual", "Atendimento em grupo", "Orientação ao professor",
  "Orientação à família", "Elaboração de material", "Avaliação pedagógica"
];
const RESOURCES = [
  "Jogos pedagógicos", "Software educativo", "Material concreto", "Pranchas de comunicação",
  "Brinquedos sensoriais", "Computador adaptado", "Livros acessíveis", "Instrumentos musicais"
];
const SHIFTS = ["Contraturno Matutino", "Contraturno Vespertino"];
const ATTENDANCE_STATUS = [
  { value: "Presente", color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" },
  { value: "Falta", color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" },
  { value: "Falta Justificada", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" },
  { value: "Cancelado", color: "bg-muted text-muted-foreground" },
];
const AEE_TYPES = ["Complementar", "Suplementar"];
const ROOM_RESOURCES = [
  "Computador com software acessível", "Impressora Braille", "Kit LIBRAS",
  "Jogos adaptados", "Material dourado", "Régua adaptada", "Engrossadores",
  "Prancha de comunicação alternativa", "Brinquedos sensoriais"
];

const AEETab = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState("sessoes");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [paeeDialogOpen, setPaeeDialogOpen] = useState(false);
  const [selectedResources, setSelectedResources] = useState<string[]>([]);
  const [searchSession, setSearchSession] = useState("");
  const [filterStudent, setFilterStudent] = useState("all");

  // AEE Session form
  const [form, setForm] = useState({
    student_id: "", session_date: new Date().toISOString().split("T")[0],
    start_time: "13:30", end_time: "14:20", shift: "Contraturno Vespertino",
    aee_teacher_name: "", session_type: "", objectives: "",
    activities_description: "", student_response: "", observations: "",
    next_session_plan: "", attendance_status: "Presente",
  });

  // PAEE form
  const [paeeForm, setPaeeForm] = useState({
    student_id: "", aee_teacher_name: "",
    sessions_per_week: "2", session_duration_minutes: "50",
    schedule_description: "", collaboration_with_teacher: "", family_guidance: "",
  });
  const [paeeTypes, setPaeeTypes] = useState<string[]>([]);
  const [paeeResources, setPaeeResources] = useState<string[]>([]);
  const [paeeObjectives, setPaeeObjectives] = useState<string[]>([""]);

  const studentsQuery = useQuery({
    queryKey: ["students-pcd-aee"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, school_id").eq("has_disability", true).order("full_name");
      if (error) throw error;
      return (data || []).filter(s => s.id && String(s.id).trim() !== "");
    },
  });

  const sessionsQuery = useQuery({
    queryKey: ["aee-sessions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("aee_sessions").select("*, students(full_name), schools(name)").order("session_date", { ascending: false }).limit(100);
      if (error) throw error;
      return data || [];
    },
  });

  const paeeQuery = useQuery({
    queryKey: ["paee-plans"],
    queryFn: async () => {
      const { data, error } = await supabase.from("paee_plans").select("*, students(full_name), schools(name)").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const createSessionMutation = useMutation({
    mutationFn: async (values: typeof form) => {
      const student = (studentsQuery.data || []).find((s: any) => s.id === values.student_id) as any;
      const { error } = await supabase.from("aee_sessions").insert({
        student_id: values.student_id, school_id: student?.school_id || "",
        session_date: values.session_date, start_time: values.start_time, end_time: values.end_time,
        shift: values.shift, aee_teacher_name: values.aee_teacher_name,
        session_type: values.session_type || null, objectives: values.objectives,
        activities_description: values.activities_description, resources_used: selectedResources,
        student_response: values.student_response || null, observations: values.observations || null,
        next_session_plan: values.next_session_plan || null, attendance_status: values.attendance_status,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["aee-sessions"] });
      logAudit({ action: "INSERT", table_name: "aee_sessions" });
      toast.success("Sessão AEE registrada");
      setDialogOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createPaeeMutation = useMutation({
    mutationFn: async (values: typeof paeeForm) => {
      const student = (studentsQuery.data || []).find((s: any) => s.id === values.student_id) as any;
      const { error } = await supabase.from("paee_plans").insert({
        student_id: values.student_id, school_id: student?.school_id || "",
        aee_teacher_name: values.aee_teacher_name, aee_type: paeeTypes,
        sessions_per_week: parseInt(values.sessions_per_week),
        session_duration_minutes: parseInt(values.session_duration_minutes),
        schedule_description: values.schedule_description || null,
        aee_objectives: paeeObjectives.filter(o => o.trim()),
        room_resources: paeeResources,
        collaboration_with_teacher: values.collaboration_with_teacher || null,
        family_guidance: values.family_guidance || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["paee-plans"] });
      logAudit({ action: "INSERT", table_name: "paee_plans" });
      toast.success("Plano PAEE criado");
      setPaeeDialogOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const sessions = sessionsQuery.data || [];
  const filteredSessions = sessions.filter((s: any) => {
    if (searchSession && !(s as any).students?.full_name?.toLowerCase().includes(searchSession.toLowerCase())) return false;
    if (filterStudent !== "all" && s.student_id !== filterStudent) return false;
    return true;
  });

  const plans = paeeQuery.data || [];

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">AEE — Atendimento Educacional Especializado</h3>

      <Tabs value={subTab} onValueChange={setSubTab}>
        <TabsList>
          <TabsTrigger value="sessoes" className="gap-1.5"><BookOpen className="h-4 w-4" /> Sessões</TabsTrigger>
          <TabsTrigger value="paee" className="gap-1.5"><ClipboardList className="h-4 w-4" /> Planos PAEE</TabsTrigger>
        </TabsList>

        <TabsContent value="sessoes" className="space-y-4">
          <div className="flex flex-wrap gap-2 justify-between items-center">
            <div className="flex gap-2 flex-wrap">
              <div className="relative min-w-[180px]">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="Buscar aluno..." value={searchSession} onChange={e => setSearchSession(e.target.value)} className="pl-8 h-8 text-sm" />
              </div>
              <Select value={filterStudent} onValueChange={setFilterStudent}>
                <SelectTrigger className="w-[160px] h-8 text-sm"><SelectValue placeholder="Aluno" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {(studentsQuery.data || []).map((s: any) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild><Button className="gap-2"><Plus className="h-4 w-4" /> Nova Sessão</Button></DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Registrar Sessão AEE</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div><Label>Aluno *</Label><Select value={form.student_id} onValueChange={v => setForm(f => ({ ...f, student_id: v }))}><SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger><SelectContent>{(studentsQuery.data || []).map((s: any) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent></Select></div>
                    <div><Label>Data</Label><Input type="date" value={form.session_date} onChange={e => setForm(f => ({ ...f, session_date: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div><Label>Início</Label><Input type="time" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} /></div>
                    <div><Label>Fim</Label><Input type="time" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} /></div>
                    <div><Label>Turno</Label><Select value={form.shift} onValueChange={v => setForm(f => ({ ...f, shift: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{SHIFTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div><Label>Professor(a) AEE *</Label><Input value={form.aee_teacher_name} onChange={e => setForm(f => ({ ...f, aee_teacher_name: e.target.value }))} /></div>
                    <div><Label>Tipo</Label><Select value={form.session_type} onValueChange={v => setForm(f => ({ ...f, session_type: v }))}><SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger><SelectContent>{SESSION_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
                  </div>
                  <div><Label>Objetivos *</Label><Textarea value={form.objectives} onChange={e => setForm(f => ({ ...f, objectives: e.target.value }))} /></div>
                  <div><Label>Atividades Realizadas *</Label><Textarea value={form.activities_description} onChange={e => setForm(f => ({ ...f, activities_description: e.target.value }))} /></div>
                  <div><Label>Recursos</Label><div className="flex flex-wrap gap-1.5 mt-1">{RESOURCES.map(r => <Badge key={r} variant={selectedResources.includes(r) ? "default" : "outline"} className="cursor-pointer text-xs" onClick={() => setSelectedResources(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r])}>{r}</Badge>)}</div></div>
                  <div><Label>Resposta do Aluno</Label><Textarea value={form.student_response} onChange={e => setForm(f => ({ ...f, student_response: e.target.value }))} /></div>
                  <div><Label>Observações</Label><Textarea value={form.observations} onChange={e => setForm(f => ({ ...f, observations: e.target.value }))} /></div>
                  <div><Label>Plano Próxima Sessão</Label><Textarea value={form.next_session_plan} onChange={e => setForm(f => ({ ...f, next_session_plan: e.target.value }))} /></div>
                  <div><Label>Presença</Label><Select value={form.attendance_status} onValueChange={v => setForm(f => ({ ...f, attendance_status: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ATTENDANCE_STATUS.map(s => <SelectItem key={s.value} value={s.value}>{s.value}</SelectItem>)}</SelectContent></Select></div>
                  <Button className="w-full" disabled={!form.student_id || !form.aee_teacher_name || !form.objectives || !form.activities_description || createSessionMutation.isPending} onClick={() => createSessionMutation.mutate(form)}>
                    {createSessionMutation.isPending ? "Salvando..." : "Registrar Sessão"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <QueryStateHandler isLoading={sessionsQuery.isLoading} isError={!!sessionsQuery.error} isEmpty={filteredSessions.length === 0} emptyMessage="Nenhuma sessão AEE registrada">
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredSessions.map((s: any) => {
                const statusObj = ATTENDANCE_STATUS.find(a => a.value === s.attendance_status);
                return (
                  <Card key={s.id}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm flex items-center gap-1.5"><BookOpen className="h-4 w-4" /> {(s as any).students?.full_name}</CardTitle>
                        <Badge className={statusObj?.color || ""}>{s.attendance_status}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground"><Calendar className="h-3 w-3" /> {s.session_date} • {s.start_time?.slice(0, 5)}-{s.end_time?.slice(0, 5)}</div>
                    </CardHeader>
                    <CardContent className="space-y-1">
                      <p className="text-xs"><strong>Prof:</strong> {s.aee_teacher_name}</p>
                      {s.session_type && <Badge variant="outline" className="text-xs">{s.session_type}</Badge>}
                      <p className="text-xs text-muted-foreground line-clamp-2">{s.objectives}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </QueryStateHandler>
        </TabsContent>

        <TabsContent value="paee" className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">Planos de Atendimento Educacional Especializado</p>
            <Dialog open={paeeDialogOpen} onOpenChange={setPaeeDialogOpen}>
              <DialogTrigger asChild><Button className="gap-2"><Plus className="h-4 w-4" /> Novo PAEE</Button></DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Novo Plano PAEE</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div><Label>Aluno *</Label><Select value={paeeForm.student_id} onValueChange={v => setPaeeForm(f => ({ ...f, student_id: v }))}><SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger><SelectContent>{(studentsQuery.data || []).map((s: any) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent></Select></div>
                    <div><Label>Professor(a) AEE *</Label><Input value={paeeForm.aee_teacher_name} onChange={e => setPaeeForm(f => ({ ...f, aee_teacher_name: e.target.value }))} /></div>
                  </div>
                  <div><Label>Tipo de AEE</Label><div className="flex gap-2 mt-1">{AEE_TYPES.map(t => <Badge key={t} variant={paeeTypes.includes(t) ? "default" : "outline"} className="cursor-pointer" onClick={() => setPaeeTypes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])}>{t}</Badge>)}</div></div>
                  <div className="grid grid-cols-3 gap-4">
                    <div><Label>Sessões/Semana</Label><Input type="number" value={paeeForm.sessions_per_week} onChange={e => setPaeeForm(f => ({ ...f, sessions_per_week: e.target.value }))} /></div>
                    <div><Label>Duração (min)</Label><Input type="number" value={paeeForm.session_duration_minutes} onChange={e => setPaeeForm(f => ({ ...f, session_duration_minutes: e.target.value }))} /></div>
                    <div><Label>Horário</Label><Input value={paeeForm.schedule_description} onChange={e => setPaeeForm(f => ({ ...f, schedule_description: e.target.value }))} placeholder="Ter/Qui 13h30" /></div>
                  </div>
                  <div>
                    <Label>Objetivos do AEE *</Label>
                    {paeeObjectives.map((obj, i) => <Input key={i} value={obj} onChange={e => { const o = [...paeeObjectives]; o[i] = e.target.value; setPaeeObjectives(o); }} className="mt-1" placeholder={`Objetivo ${i + 1}`} />)}
                    <Button variant="ghost" size="sm" className="mt-1" onClick={() => setPaeeObjectives(o => [...o, ""])}>+ Adicionar objetivo</Button>
                  </div>
                  <div><Label>Recursos da Sala</Label><div className="flex flex-wrap gap-1.5 mt-1">{ROOM_RESOURCES.map(r => <Badge key={r} variant={paeeResources.includes(r) ? "default" : "outline"} className="cursor-pointer text-xs" onClick={() => setPaeeResources(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r])}>{r}</Badge>)}</div></div>
                  <div><Label>Articulação com Professor Regular</Label><Textarea value={paeeForm.collaboration_with_teacher} onChange={e => setPaeeForm(f => ({ ...f, collaboration_with_teacher: e.target.value }))} /></div>
                  <div><Label>Orientação à Família</Label><Textarea value={paeeForm.family_guidance} onChange={e => setPaeeForm(f => ({ ...f, family_guidance: e.target.value }))} /></div>
                  <Button className="w-full" disabled={!paeeForm.student_id || !paeeForm.aee_teacher_name || paeeObjectives.filter(o => o.trim()).length === 0 || createPaeeMutation.isPending} onClick={() => createPaeeMutation.mutate(paeeForm)}>
                    {createPaeeMutation.isPending ? "Salvando..." : "Criar PAEE"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          <QueryStateHandler isLoading={paeeQuery.isLoading} isError={!!paeeQuery.error} isEmpty={plans.length === 0} emptyMessage="Nenhum plano PAEE cadastrado">
            <div className="grid gap-4 md:grid-cols-2">
              {plans.map((p: any) => (
                <Card key={p.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2"><ClipboardList className="h-4 w-4" /> {(p as any).students?.full_name}</CardTitle>
                      <Badge variant={p.status === "ativo" ? "default" : "outline"}>{p.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{(p as any).schools?.name} — {p.academic_year}</p>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm"><strong>Prof. AEE:</strong> {p.aee_teacher_name}</p>
                    <div className="flex gap-1 flex-wrap">{(p.aee_type || []).map((t: string) => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}</div>
                    <p className="text-xs text-muted-foreground">{p.sessions_per_week}x/sem • {p.session_duration_minutes}min</p>
                    {(p.aee_objectives || []).length > 0 && (
                      <ul className="text-xs space-y-0.5 list-disc list-inside text-muted-foreground">
                        {(p.aee_objectives || []).slice(0, 3).map((o: string, i: number) => <li key={i}>{o}</li>)}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </QueryStateHandler>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AEETab;
