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
import { toast } from "sonner";
import { Plus, ClipboardList } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import QueryStateHandler from "@/components/QueryStateHandler";

const AEE_TYPES = ["Complementar", "Suplementar"];
const ROOM_RESOURCES = [
  "Computador com software acessível", "Impressora Braille", "Kit LIBRAS",
  "Jogos adaptados", "Material dourado", "Régua adaptada", "Engrossadores",
  "Prancha de comunicação alternativa", "Brinquedos sensoriais"
];

const PAEETab = () => {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedResources, setSelectedResources] = useState<string[]>([]);
  const [objectives, setObjectives] = useState<string[]>([""]);

  const [form, setForm] = useState({
    student_id: "", aee_teacher_name: "",
    sessions_per_week: "2", session_duration_minutes: "50",
    schedule_description: "", collaboration_with_teacher: "",
    family_guidance: "",
  });

  const studentsQuery = useQuery({
    queryKey: ["students-pcd-paee"],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("id, full_name, school_id").eq("has_disability", true).order("full_name");
      if (error) throw error;
      return (data || []).filter(s => s.id && String(s.id).trim() !== "");
    },
  });

  const plansQuery = useQuery({
    queryKey: ["paee-plans"],
    queryFn: async () => {
      const { data, error } = await supabase.from("paee_plans").select("*, students(full_name), schools(name)").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (values: typeof form) => {
      const student = (studentsQuery.data || []).find((s: any) => s.id === values.student_id) as any;
      const { error } = await supabase.from("paee_plans").insert({
        student_id: values.student_id,
        school_id: student?.school_id || "",
        aee_teacher_name: values.aee_teacher_name,
        aee_type: selectedTypes,
        sessions_per_week: parseInt(values.sessions_per_week),
        session_duration_minutes: parseInt(values.session_duration_minutes),
        schedule_description: values.schedule_description || null,
        aee_objectives: objectives.filter(o => o.trim()),
        room_resources: selectedResources,
        collaboration_with_teacher: values.collaboration_with_teacher || null,
        family_guidance: values.family_guidance || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["paee-plans"] });
      logAudit({ action: "INSERT", table_name: "paee_plans" });
      toast.success("Plano PAEE criado");
      setDialogOpen(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const plans = plansQuery.data || [];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Planos de AEE (PAEE)</h3>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" /> Novo PAEE</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Novo Plano PAEE</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Aluno *</Label>
                  <Select value={form.student_id} onValueChange={v => setForm(f => ({ ...f, student_id: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>{(studentsQuery.data || []).map((s: any) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Professor(a) AEE *</Label><Input value={form.aee_teacher_name} onChange={e => setForm(f => ({ ...f, aee_teacher_name: e.target.value }))} /></div>
              </div>
              <div>
                <Label>Tipo de AEE</Label>
                <div className="flex gap-2 mt-1">
                  {AEE_TYPES.map(t => (
                    <Badge key={t} variant={selectedTypes.includes(t) ? "default" : "outline"} className="cursor-pointer" onClick={() => setSelectedTypes(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])}>
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><Label>Sessões/Semana</Label><Input type="number" value={form.sessions_per_week} onChange={e => setForm(f => ({ ...f, sessions_per_week: e.target.value }))} /></div>
                <div><Label>Duração (min)</Label><Input type="number" value={form.session_duration_minutes} onChange={e => setForm(f => ({ ...f, session_duration_minutes: e.target.value }))} /></div>
                <div><Label>Horário</Label><Input value={form.schedule_description} onChange={e => setForm(f => ({ ...f, schedule_description: e.target.value }))} placeholder="Ter/Qui 13h30" /></div>
              </div>
              <div>
                <Label>Objetivos do AEE *</Label>
                {objectives.map((obj, i) => (
                  <Input key={i} value={obj} onChange={e => { const o = [...objectives]; o[i] = e.target.value; setObjectives(o); }} className="mt-1" placeholder={`Objetivo ${i + 1}`} />
                ))}
                <Button variant="ghost" size="sm" className="mt-1" onClick={() => setObjectives(o => [...o, ""])}>+ Adicionar objetivo</Button>
              </div>
              <div>
                <Label>Recursos da Sala de Recursos</Label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {ROOM_RESOURCES.map(r => (
                    <Badge key={r} variant={selectedResources.includes(r) ? "default" : "outline"} className="cursor-pointer text-xs" onClick={() => setSelectedResources(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r])}>
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
              <div><Label>Articulação com Professor Regular</Label><Textarea value={form.collaboration_with_teacher} onChange={e => setForm(f => ({ ...f, collaboration_with_teacher: e.target.value }))} /></div>
              <div><Label>Orientação à Família</Label><Textarea value={form.family_guidance} onChange={e => setForm(f => ({ ...f, family_guidance: e.target.value }))} /></div>
              <Button className="w-full" disabled={!form.student_id || !form.aee_teacher_name || objectives.filter(o => o.trim()).length === 0 || createMutation.isPending} onClick={() => createMutation.mutate(form)}>
                {createMutation.isPending ? "Salvando..." : "Criar PAEE"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <QueryStateHandler isLoading={plansQuery.isLoading} isError={!!plansQuery.error} isEmpty={plans.length === 0} emptyMessage="Nenhum plano PAEE cadastrado">
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((p: any) => (
            <Card key={p.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ClipboardList className="h-4 w-4" />
                    {(p as any).students?.full_name}
                  </CardTitle>
                  <Badge variant={p.status === "ativo" ? "default" : "outline"}>{p.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{(p as any).schools?.name} — {p.academic_year}</p>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm"><strong>Prof. AEE:</strong> {p.aee_teacher_name}</p>
                <div className="flex gap-1 flex-wrap">
                  {(p.aee_type || []).map((t: string) => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}
                </div>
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
    </div>
  );
};

export default PAEETab;
