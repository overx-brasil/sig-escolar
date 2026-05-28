import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { GripVertical, Save, PlayCircle, Loader2, Trophy, CalendarDays, ClipboardCheck } from "lucide-react";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { logAudit } from "@/lib/auditLog";
import { cn } from "@/lib/utils";

interface Criterion {
  order: number;
  code: string;
  label: string;
  weight: number;
  is_active: boolean;
  is_eliminatory: boolean;
}

function SortableCriterion({ criterion, onUpdate }: { criterion: Criterion; onUpdate: (c: Criterion) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: criterion.code });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-4 p-4 bg-white border border-primary/5 rounded-2xl mb-3 shadow-soft group hover:border-primary/20 transition-all">
      <button {...attributes} {...listeners} className="cursor-grab text-primary/20 hover:text-primary transition-colors p-1">
        <GripVertical className="h-5 w-5" />
      </button>
      <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center font-black text-xs text-primary shadow-inner border border-primary/5">
         {criterion.order}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-black text-xs text-indigo-950 uppercase tracking-tight truncate">{criterion.label}</p>
        <div className="flex items-center gap-3 mt-1.5">
          <Badge className={cn("text-[8px] font-black uppercase px-2 py-0 h-4 border-none shadow-none", 
             criterion.is_eliminatory ? "bg-rose-500 text-white" : "bg-emerald-500/10 text-emerald-600")}>
             {criterion.is_eliminatory ? "Eliminatório" : "Classificatório"}
          </Badge>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Peso:</span>
            <Input
              type="number"
              value={criterion.weight}
              onChange={e => onUpdate({ ...criterion, weight: Number(e.target.value) })}
              className="h-6 w-16 text-[10px] font-black bg-primary/[0.02] border-primary/10 rounded-lg text-center p-0"
            />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
         <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">{criterion.is_active ? "ATIVO" : "INATIVO"}</span>
         <Switch
           checked={criterion.is_active}
           onCheckedChange={v => onUpdate({ ...criterion, is_active: v })}
           className="data-[state=checked]:bg-emerald-500"
         />
      </div>
    </div>
  );
}

interface LotteryConfigTabProps {
  configId?: string;
  onConfigChange?: (id: string) => void;
}

export default function LotteryConfigTab({ configId, onConfigChange }: LotteryConfigTabProps) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("Sorteio de Vagas 2026");
  const [inscStart, setInscStart] = useState("");
  const [inscEnd, setInscEnd] = useState("");
  const [lotteryDate, setLotteryDate] = useState("");
  const [reassignStart, setReassignStart] = useState("");
  const [reassignEnd, setReassignEnd] = useState("");
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const { data: config, isLoading } = useQuery({
    queryKey: ["lottery-config", configId],
    queryFn: async () => {
      if (configId) {
        const { data } = await supabase.from("enrollment_lottery_configs").select("*").eq("id", configId).maybeSingle();
        return data;
      }
      const { data } = await supabase.from("enrollment_lottery_configs").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle();
      return data;
    },
  });

  const { data: vacancyData } = useQuery({
    queryKey: ["vacancy-calc"],
    queryFn: async () => {
      const { data: schools } = await supabase.from("schools").select("id, name").order("name");
      const { data: classes } = await supabase.from("classes").select("id, school_id, grade, shift, max_students, is_active").eq("is_active", true);
      const { data: enrollments } = await supabase.from("enrollments").select("id, class_id, status").eq("status", "Matriculado");
      const enrollCountByClass: Record<string, number> = {};
      enrollments?.forEach(e => { enrollCountByClass[e.class_id] = (enrollCountByClass[e.class_id] || 0) + 1; });
      return (schools || []).map(s => {
        const schoolClasses = (classes || []).filter(c => c.school_id === s.id);
        const total = schoolClasses.reduce((sum, c) => sum + (c.max_students || 30), 0);
        const occupied = schoolClasses.reduce((sum, c) => sum + (enrollCountByClass[c.id] || 0), 0);
        return { ...s, total, occupied, available: total - occupied, classes: schoolClasses.map(c => ({ ...c, enrolled: enrollCountByClass[c.id] || 0 })) };
      });
    },
  });

  useEffect(() => {
    if (config) {
      setTitle(config.title);
      setInscStart(config.inscription_start || "");
      setInscEnd(config.inscription_end || "");
      setLotteryDate(config.lottery_date || "");
      setReassignStart(config.reassignment_start || "");
      setReassignEnd(config.reassignment_end || "");
      setCriteria((config.priority_criteria as any[]) || []);
      onConfigChange?.(config.id);
    } else if (!isLoading) {
      setCriteria([
        { order: 1, code: "PCD", label: "Pessoa com Deficiência", weight: 1000, is_active: true, is_eliminatory: true },
        { order: 2, code: "TEA", label: "Transtorno do Espectro Autista", weight: 900, is_active: true, is_eliminatory: true },
        { order: 3, code: "VIOLENCIA", label: "Vítima de violência doméstica", weight: 800, is_active: true, is_eliminatory: false },
        { order: 4, code: "ACOLHIMENTO", label: "Aluno em acolhimento institucional", weight: 700, is_active: true, is_eliminatory: false },
        { order: 5, code: "ZONEAMENTO", label: "Proximidade residência-escola", weight: 500, is_active: true, is_eliminatory: false },
        { order: 6, code: "IRMAOS", label: "Irmãos na escola", weight: 400, is_active: true, is_eliminatory: false },
        { order: 7, code: "REDE_PUBLICA", label: "Já integra rede pública", weight: 300, is_active: true, is_eliminatory: false },
        { order: 8, code: "REPETENTE", label: "Aluno repetente", weight: 200, is_active: true, is_eliminatory: false },
        { order: 9, code: "BOLSA_FAMILIA", label: "Beneficiário Bolsa Família", weight: 100, is_active: true, is_eliminatory: false },
        { order: 10, code: "BAIXA_RENDA", label: "Baixa renda familiar (CadÚnico/Faixa de Renda)", weight: 150, is_active: true, is_eliminatory: false },
        { order: 11, code: "MENOR_IDADE", label: "Menor idade", weight: 50, is_active: true, is_eliminatory: false },
      ]);
    }
  }, [config, isLoading]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = criteria.findIndex(c => c.code === active.id);
    const newIndex = criteria.findIndex(c => c.code === over.id);
    const reordered = arrayMove(criteria, oldIndex, newIndex).map((c, i) => ({ ...c, order: i + 1 }));
    setCriteria(reordered);
  };

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      title,
      inscription_start: inscStart || null,
      inscription_end: inscEnd || null,
      lottery_date: lotteryDate || null,
      reassignment_start: reassignStart || null,
      reassignment_end: reassignEnd || null,
      priority_criteria: criteria,
    };
    if (config?.id) {
      const { error } = await supabase.from("enrollment_lottery_configs").update(payload as any).eq("id", config.id);
      if (error) toast.error(error.message);
      else { toast.success("Configuração salva!"); logAudit({ action: "UPDATE", table_name: "enrollment_lottery_configs", record_id: config.id, module: "Sorteio" }); }
    } else {
      const { data, error } = await supabase.from("enrollment_lottery_configs").insert(payload as any).select().single();
      if (error) toast.error(error.message);
      else { toast.success("Configuração criada!"); onConfigChange?.(data.id); logAudit({ action: "INSERT", table_name: "enrollment_lottery_configs", record_id: data.id, module: "Sorteio" }); }
    }
    setSaving(false);
    queryClient.invalidateQueries({ queryKey: ["lottery-config"] });
  };

  const handleOpenInscriptions = async () => {
    if (!config?.id) { toast.error("Salve a configuração primeiro"); return; }
    const { error } = await supabase.from("enrollment_lottery_configs").update({ status: "inscricoes_abertas" } as any).eq("id", config.id);
    if (error) toast.error(error.message);
    else { toast.success("Inscrições abertas!"); queryClient.invalidateQueries({ queryKey: ["lottery-config"] }); }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
        <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center gap-4">
           <div className="w-12 h-12 rounded-[1.2rem] bg-white flex items-center justify-center text-primary shadow-soft border border-primary/10">
              <ClipboardCheck className="h-6 w-6" />
           </div>
           <div>
              <CardTitle className="text-lg font-black tracking-tighter text-indigo-950 uppercase">Configuração do Processo</CardTitle>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Defina os parâmetros temporais</p>
           </div>
           {config?.status && (
              <Badge className="ml-auto bg-primary/10 text-primary border-none rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-widest shadow-sm">
                 {config.status.replace(/_/g, " ")}
              </Badge>
           )}
        </div>
        <CardContent className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-12 space-y-2">
              <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-2">Título do Edital</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} className="h-14 bg-white border-primary/10 rounded-2xl font-bold text-sm shadow-inner" />
            </div>
            
            <div className="md:col-span-4 space-y-2">
               <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-2">Abertura Inscrições</Label>
               <div className="relative">
                  <CalendarDays className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                  <Input type="date" value={inscStart} onChange={e => setInscStart(e.target.value)} className="h-12 pl-12 bg-white border-primary/10 rounded-xl font-bold text-xs" />
               </div>
            </div>
            <div className="md:col-span-4 space-y-2">
               <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-2">Fechamento Inscrições</Label>
               <div className="relative">
                  <CalendarDays className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/40" />
                  <Input type="date" value={inscEnd} onChange={e => setInscEnd(e.target.value)} className="h-12 pl-12 bg-white border-primary/10 rounded-xl font-bold text-xs" />
               </div>
            </div>
            <div className="md:col-span-4 space-y-2">
               <Label className="text-[10px] font-black text-primary uppercase tracking-widest ml-2">Data do Sorteio Final</Label>
               <div className="relative">
                  <Trophy className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                  <Input type="date" value={lotteryDate} onChange={e => setLotteryDate(e.target.value)} className="h-12 pl-12 bg-primary/5 border-primary/20 text-primary rounded-xl font-black text-xs" />
               </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
        <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center gap-4">
           <div className="w-12 h-12 rounded-[1.2rem] bg-white flex items-center justify-center text-primary shadow-soft border border-primary/10">
              <GripVertical className="h-6 w-6" />
           </div>
           <div>
              <CardTitle className="text-lg font-black tracking-tighter text-indigo-950 uppercase">Critérios de Elegibilidade</CardTitle>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Arraste para definir a hierarquia de peso</p>
           </div>
        </div>
        <CardContent className="p-8">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={criteria.map(c => c.code)} strategy={verticalListSortingStrategy}>
              {criteria.map(c => (
                <SortableCriterion key={c.code} criterion={c} onUpdate={updated => setCriteria(prev => prev.map(p => p.code === updated.code ? updated : p))} />
              ))}
            </SortableContext>
          </DndContext>
        </CardContent>
      </Card>

      {vacancyData && vacancyData.length > 0 && (
        <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden">
          <div className="p-8 bg-primary/5 border-b border-primary/10 flex items-center gap-4">
             <div className="w-12 h-12 rounded-[1.2rem] bg-white flex items-center justify-center text-primary shadow-soft border border-primary/10">
                <School className="h-6 w-6" />
             </div>
             <div>
                <CardTitle className="text-lg font-black tracking-tighter text-indigo-950 uppercase">Oferta de Vagas por Unidade</CardTitle>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Disponibilidade atual na rede municipal</p>
             </div>
          </div>
          <CardContent className="p-8">
            <div className="rounded-2xl border border-primary/5 overflow-hidden shadow-soft">
              <Table>
                <TableHeader>
                  <TableRow className="bg-primary/[0.02]">
                    <TableHead className="p-4 font-black text-[10px] uppercase tracking-widest text-muted-foreground">Instituição de Ensino</TableHead>
                    <TableHead className="p-4 font-black text-[10px] uppercase tracking-widest text-muted-foreground text-center">Teto Operacional</TableHead>
                    <TableHead className="p-4 font-black text-[10px] uppercase tracking-widest text-muted-foreground text-center">Matrículas Ativas</TableHead>
                    <TableHead className="p-4 font-black text-[10px] uppercase tracking-widest text-muted-foreground text-center">Saldo Disponível</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {vacancyData.map(s => (
                    <TableRow key={s.id} className="hover:bg-primary/[0.02] transition-colors border-b border-primary/5">
                      <TableCell className="p-4 font-black text-xs text-indigo-950 uppercase">{s.name}</TableCell>
                      <TableCell className="p-4 text-center font-bold text-xs text-muted-foreground">{s.total}</TableCell>
                      <TableCell className="p-4 text-center font-bold text-xs text-muted-foreground">{s.occupied}</TableCell>
                      <TableCell className="p-4 text-center">
                        <Badge className={cn("rounded-full px-4 py-1 h-6 text-[9px] font-black uppercase tracking-widest border-none shadow-sm", 
                           s.available > 10 ? "bg-emerald-500 text-white" : 
                           s.available > 0 ? "bg-amber-500 text-white" : "bg-rose-500 text-white")}>
                          {s.available} LUGAR(ES)
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-end gap-4 pt-4">
        {config?.status === "configurando" && (
          <Button onClick={handleOpenInscriptions} variant="outline" className="h-14 px-8 rounded-2xl font-black text-xs uppercase tracking-widest border-primary/20 text-primary hover:bg-primary/5 shadow-sm transition-all flex items-center gap-3">
            <PlayCircle className="h-5 w-5" /> Abrir Inscrições
          </Button>
        )}
        <Button onClick={handleSave} disabled={saving} className="h-14 px-10 bg-primary hover:bg-primary/90 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-2xl transition-all flex items-center gap-3">
          {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
          Salvar Configurações Smed
        </Button>
      </div>
    </div>
  );
}
