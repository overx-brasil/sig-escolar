import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, MoreVertical, ArrowRight } from "lucide-react";
import { differenceInDays, differenceInHours, format } from "date-fns";
import { toast } from "sonner";
import { logAudit } from "@/lib/auditLog";
import { cn } from "@/lib/utils";

const COLUMNS = [
  { key: "pendente", label: "Pendentes", color: "bg-slate-50/50", borderColor: "border-slate-200", iconColor: "text-slate-400" },
  { key: "encaminhado", label: "Encaminhados", color: "bg-blue-50/50", borderColor: "border-blue-200", iconColor: "text-blue-500" },
  { key: "em_atendimento", label: "Em Atendimento", color: "bg-amber-50/50", borderColor: "border-amber-200", iconColor: "text-amber-500" },
  { key: "retorno_escola", label: "Retorno Escola", color: "bg-purple-50/50", borderColor: "border-purple-200", iconColor: "text-purple-500" },
  { key: "concluido", label: "Concluídos", color: "bg-emerald-50/50", borderColor: "border-emerald-200", iconColor: "text-emerald-500" },
  { key: "cancelado", label: "Cancelados", color: "bg-rose-50/50", borderColor: "border-rose-200", iconColor: "text-rose-500" },
];


const PRIORITY_BADGE: Record<string, { label: string; className: string }> = {
  urgente: { label: "Urgente", className: "bg-red-600 text-white" },
  alta: { label: "Alta", className: "bg-orange-500 text-white" },
  media: { label: "Média", className: "bg-yellow-500 text-white" },
  baixa: { label: "Baixa", className: "bg-gray-400 text-white" },
};

const TYPE_ICONS: Record<string, string> = {
  UBS: "🏥",
  CAPS: "🧠",
  CAPSi: "🧒",
  CRAS: "🏢",
  CREAS: "🛡️",
  "Conselho Tutelar": "⚖️",
};

const REFERRAL_TYPES = ["UBS", "CAPS", "CAPSi", "CRAS", "CREAS", "Conselho Tutelar"];
const PRIORITIES = ["urgente", "alta", "media", "baixa"];

export function MentalHealthReferralsTab() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [feedbackDialog, setFeedbackDialog] = useState<{ id: string; currentStatus: string; nextStatus: string; existingNotes: string | null } | null>(null);
  const [feedbackText, setFeedbackText] = useState("");
  const [selectedNextStatus, setSelectedNextStatus] = useState("");
  const [recentlyMoved, setRecentlyMoved] = useState<Set<string>>(new Set());

  // New referral form
  const [formSchoolId, setFormSchoolId] = useState("");
  const [formStudentId, setFormStudentId] = useState("");
  const [formType, setFormType] = useState("");
  const [formPriority, setFormPriority] = useState("media");
  const [formExternalUnit, setFormExternalUnit] = useState("");
  const [formNotes, setFormNotes] = useState("");

  const { data: referrals } = useQuery({
    queryKey: ["mental-health-referrals-kanban"],
    queryFn: async () => {
      const { data } = await supabase
        .from("mental_health_referrals")
        .select("*, students(full_name), schools(name)")
        .order("referred_at", { ascending: false });
      return data || [];
    },
  });

  const { data: schools } = useQuery({
    queryKey: ["schools-select"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").order("name");
      return data || [];
    },
  });

  const { data: students } = useQuery({
    queryKey: ["students-referral-select", formSchoolId],
    queryFn: async () => {
      let q = supabase.from("students").select("id, full_name, school_id").eq("is_active", true).order("full_name");
      if (formSchoolId) q = q.eq("school_id", formSchoolId);
      const { data } = await q.limit(500);
      return data || [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        student_id: formStudentId,
        school_id: formSchoolId,
        referral_type: formType,
        priority: formPriority,
        status: "pendente",
        external_unit: formExternalUnit || null,
        feedback_notes: formNotes || null,
      };
      const { data, error } = await supabase.from("mental_health_referrals").insert(payload).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["mental-health-referrals-kanban"] });
      queryClient.invalidateQueries({ queryKey: ["mental-health-referrals-dash"] });
      logAudit({ table_name: "mental_health_referrals", action: "INSERT", record_id: data.id, module: "saude-mental", new_values: data });
      toast.success("Encaminhamento criado com sucesso!");
      resetForm();
      setDialogOpen(false);
    },
    onError: () => toast.error("Erro ao criar encaminhamento"),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, newStatus, notes, existingNotes }: { id: string; newStatus: string; notes: string; existingNotes: string | null }) => {
      const timestamp = format(new Date(), "dd/MM HH:mm");
      const targetLabel = COLUMNS.find(c => c.key === newStatus)?.label || newStatus;
      const newEntry = notes ? `[${timestamp}] → ${targetLabel}: ${notes}` : `[${timestamp}] → ${targetLabel}`;
      const accumulatedNotes = existingNotes ? `${newEntry}\n${existingNotes}` : newEntry;
      const update: Record<string, any> = { status: newStatus, feedback_notes: accumulatedNotes };
      if (newStatus === "concluido") update.return_date = new Date().toISOString();
      const { data, error } = await supabase.from("mental_health_referrals").update(update).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["mental-health-referrals-kanban"] });
      queryClient.invalidateQueries({ queryKey: ["mental-health-referrals-dash"] });
      logAudit({ table_name: "mental_health_referrals", action: "UPDATE", record_id: data.id, module: "saude-mental", new_values: data });
      toast.success("Status atualizado!");
      setFeedbackDialog(null);
      setFeedbackText("");
      setSelectedNextStatus("");
      // Add to recentlyMoved for 60s pulse
      setRecentlyMoved(prev => new Set(prev).add(data.id));
      setTimeout(() => {
        setRecentlyMoved(prev => {
          const next = new Set(prev);
          next.delete(data.id);
          return next;
        });
      }, 60000);
    },
    onError: () => toast.error("Erro ao atualizar status"),
  });

  const resetForm = () => {
    setFormSchoolId(""); setFormStudentId(""); setFormType(""); setFormPriority("media");
    setFormExternalUnit(""); setFormNotes("");
  };

  const openTransitionDialog = (id: string, currentStatus: string, existingNotes: string | null, preselect?: string) => {
    setFeedbackDialog({ id, currentStatus, nextStatus: preselect || "", existingNotes });
    setSelectedNextStatus(preselect || "");
    setFeedbackText("");
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <h3 className="text-xl font-black text-slate-950 tracking-tighter uppercase">Protocolo Interinstitucional</h3>
          <p className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none italic">Fluxo de Encaminhamentos Escola ↔ Rede de Apoio</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-widest px-8 shadow-xl shadow-indigo-100 transition-all active:scale-95">
              <Plus className="h-5 w-5 mr-2" /> Novo Encaminhamento
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg rounded-[2.5rem] border-none shadow-2xl bg-white/95 backdrop-blur-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black text-slate-950 tracking-tighter uppercase">Novo Encaminhamento</DialogTitle>
              <p className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none italic">Inicie o fluxo de atendimento externo</p>
            </DialogHeader>
            <div className="space-y-6 py-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Escola *</Label>
                  <Select value={formSchoolId} onValueChange={(v) => { setFormSchoolId(v); setFormStudentId(""); }}>
                    <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50 focus:ring-indigo-500/20"><SelectValue placeholder="Selecionar" /></SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-premium">
                      {schools?.map((s) => <SelectItem key={s.id} value={s.id} className="text-xs font-bold uppercase">{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Aluno *</Label>
                  <Select value={formStudentId} onValueChange={setFormStudentId} disabled={!formSchoolId}>
                    <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50 focus:ring-indigo-500/20"><SelectValue placeholder="Selecionar" /></SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-premium">
                      {students?.filter((st) => st.school_id === formSchoolId).map((st) => (
                        <SelectItem key={st.id} value={st.id} className="text-xs font-bold uppercase">{st.full_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tipo de Serviço *</Label>
                  <Select value={formType} onValueChange={setFormType}>
                    <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50 focus:ring-indigo-500/20"><SelectValue placeholder="Tipo de serviço" /></SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-premium">
                      {REFERRAL_TYPES.map((t) => <SelectItem key={t} value={t} className="text-xs font-bold uppercase">{TYPE_ICONS[t] || "📋"} {t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Prioridade</Label>
                  <Select value={formPriority} onValueChange={setFormPriority}>
                    <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50 focus:ring-indigo-500/20"><SelectValue /></SelectTrigger>
                    <SelectContent className="rounded-xl border-none shadow-premium">
                      {PRIORITIES.map((p) => <SelectItem key={p} value={p} className="text-xs font-bold uppercase">{PRIORITY_BADGE[p].label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Unidade Externa</Label>
                <input
                  className="flex h-12 w-full rounded-xl border border-slate-100 bg-slate-50 px-4 py-2 text-xs font-bold uppercase focus:ring-2 focus:ring-indigo-500/20 outline-none"
                  value={formExternalUnit}
                  onChange={(e) => setFormExternalUnit(e.target.value)}
                  placeholder="Nome da UBS, CAPS, CRAS..."
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Motivo / Observações</Label>
                <Textarea value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Descreva o motivo do encaminhamento..." className="rounded-2xl bg-slate-50 border-slate-100 p-4 text-xs font-medium italic" rows={3} />
              </div>
            </div>
            <DialogFooter className="bg-slate-50/50 p-10 -mx-6 -mb-6 border-t border-slate-100 gap-4">
              <Button variant="ghost" onClick={() => setDialogOpen(false)} className="h-12 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-400">Cancelar</Button>
              <Button className="h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-widest px-10 shadow-lg shadow-indigo-100" onClick={() => createMutation.mutate()} disabled={!formStudentId || !formSchoolId || !formType || createMutation.isPending}>
                {createMutation.isPending ? "Salvando..." : "Criar Encaminhamento"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-6 overflow-x-auto pb-8 min-h-[600px] scrollbar-hide">
        {COLUMNS.map((col) => {
          const items = referrals?.filter((r: any) => r.status === col.key) || [];
          return (
            <div key={col.key} className={cn("flex-shrink-0 w-80 rounded-[2.5rem] p-6 space-y-6 border transition-all duration-500", col.color, col.borderColor)}>
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-3">
                  <div className={cn("w-2 h-2 rounded-full", col.iconColor.replace("text-", "bg-"))} />
                  <h4 className="text-xs font-black text-slate-950 uppercase tracking-widest">{col.label}</h4>
                </div>
                <Badge variant="outline" className="rounded-lg border-slate-200 text-slate-400 text-[10px] font-black px-2 py-0.5">{items.length}</Badge>
              </div>
              
              <div className="space-y-4">
              {items.map((r: any) => {
                  const priority = PRIORITY_BADGE[r.priority] || PRIORITY_BADGE.media;
                  const days = differenceInDays(new Date(), new Date(r.referred_at));
                  const otherStatuses = COLUMNS.filter(c => c.key !== r.status);
                  const isMoved = recentlyMoved.has(r.id);
                  const isRecentUpdate = r.updated_at && differenceInHours(new Date(), new Date(r.updated_at)) < 2;
                  
                  return (
                    <Card key={r.id} className={cn("border-none shadow-sm rounded-3xl overflow-hidden group hover:shadow-premium hover:scale-[1.02] transition-all cursor-grab active:cursor-grabbing relative", 
                       isMoved ? "ring-2 ring-indigo-500 animate-in zoom-in-95" : "bg-white/80 backdrop-blur-md")}>
                      {isRecentUpdate && <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />}
                      <CardContent className="p-6 space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1 flex-1 min-w-0">
                            <p className="text-xs font-black text-slate-950 uppercase tracking-tight truncate">{r.students?.full_name || "—"}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase truncate">{r.schools?.name || "—"}</p>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 rounded-xl hover:bg-slate-100">
                                <MoreVertical className="h-4 w-4 text-slate-400" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-2xl border-none shadow-premium p-2">
                              {otherStatuses.map(c => (
                                <DropdownMenuItem key={c.key} onClick={() => openTransitionDialog(r.id, r.status, r.feedback_notes, c.key)} className="rounded-xl text-[9px] font-black uppercase tracking-widest gap-3 focus:bg-indigo-50 focus:text-indigo-600 p-3">
                                  Mover → {c.label}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div className="flex items-center gap-3 py-2 border-y border-slate-50">
                          <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-lg">
                             {TYPE_ICONS[r.referral_type] || "📋"}
                          </div>
                          <div className="space-y-0.5">
                             <p className="text-[10px] font-black text-slate-950 uppercase tracking-tighter leading-none">{r.referral_type}</p>
                             <p className="text-[9px] font-bold text-slate-400 truncate max-w-[140px]">{r.external_unit || "Unidade não informada"}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <Badge className={cn("text-[8px] font-black uppercase tracking-widest rounded-lg px-2.5 py-1 border-none shadow-sm", priority.className)}>
                             {priority.label}
                          </Badge>
                          <div className="flex items-center gap-1 text-slate-300">
                             <Clock className="h-3 w-3" />
                             <span className="text-[9px] font-black">{days}d</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
                {items.length === 0 && (
                   <div className="py-12 flex flex-col items-center justify-center opacity-20 border-2 border-dashed border-slate-200 rounded-[2rem]">
                      <Plus className="h-6 w-6 mb-2" />
                      <p className="text-[8px] font-black uppercase tracking-widest">Sem registros</p>
                   </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Transition/Feedback Dialog */}
      <Dialog open={!!feedbackDialog} onOpenChange={(o) => { if (!o) setFeedbackDialog(null); }}>
        <DialogContent className="max-w-md rounded-[2.5rem] border-none shadow-2xl bg-white/95 backdrop-blur-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-slate-950 tracking-tighter uppercase">Atualizar Fluxo</DialogTitle>
            <p className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest leading-none italic">Registre o andamento do atendimento externo</p>
          </DialogHeader>
          <div className="space-y-4 py-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Status de Destino</Label>
              <Select value={selectedNextStatus} onValueChange={setSelectedNextStatus}>
                <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50 focus:ring-indigo-500/20"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-xl border-none shadow-premium">
                  {COLUMNS.map((c) => <SelectItem key={c.key} value={c.key} className="text-xs font-bold uppercase">{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Notas de Feedback</Label>
              <Textarea 
                value={feedbackText} 
                onChange={(e) => setFeedbackText(e.target.value)} 
                placeholder="Detalhes sobre o atendimento, contra-referência ou observações da unidade externa..." 
                className="rounded-2xl bg-slate-50 border-slate-100 p-4 text-xs font-medium italic" 
                rows={4} 
              />
            </div>
          </div>
          <DialogFooter className="bg-slate-50/50 p-10 -mx-6 -mb-6 border-t border-slate-100 gap-4">
            <Button variant="ghost" onClick={() => setFeedbackDialog(null)} className="h-12 rounded-xl font-black text-[10px] uppercase tracking-widest text-slate-400">Cancelar</Button>
            <Button 
              className="h-12 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] uppercase tracking-widest px-10 shadow-lg shadow-indigo-100" 
              onClick={() => statusMutation.mutate({ 
                id: feedbackDialog!.id, 
                newStatus: selectedNextStatus, 
                notes: feedbackText, 
                existingNotes: feedbackDialog!.existingNotes 
              })} 
              disabled={!selectedNextStatus || statusMutation.isPending}
            >
              {statusMutation.isPending ? "Processando..." : "Confirmar Movimentação"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
