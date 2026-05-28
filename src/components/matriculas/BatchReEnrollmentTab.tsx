import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { RefreshCw, Loader2, CheckCircle2, GraduationCap, School, Users, ShieldCheck, Sparkles } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import { cn, isUUID } from "@/lib/utils";

export default function BatchReEnrollmentTab({ schools }: { schools: { id: string; name: string }[] }) {
  const queryClient = useQueryClient();
  const [sourceSchool, setSourceSchool] = useState("");
  const [sourceClass, setSourceClass] = useState("");
  const [destClass, setDestClass] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);

  const { data: classes } = useQuery({
    queryKey: ["reenroll-classes", sourceSchool],
    enabled: !!sourceSchool,
    queryFn: async () => {
      const { data } = await supabase
        .from("classes")
        .select("id, name, grade, shift, academic_year")
        .eq("school_id", sourceSchool)
        .eq("is_active", true)
        .order("name");
      return data || [];
    },
  });

  const { data: enrollments, isLoading } = useQuery({
    queryKey: ["reenroll-students", sourceClass],
    enabled: !!sourceClass,
    queryFn: async () => {
      const { data } = await supabase
        .from("enrollments")
        .select("id, student_id, students(id, full_name, cpf), classes(name, grade)")
        .eq("class_id", sourceClass)
        .eq("status", "Matriculado")
        .order("created_at");
      return data || [];
    },
  });

  const destOptions = classes?.filter(c => c.id !== sourceClass) || [];

  const toggleAll = () => {
    if (!enrollments) return;
    if (selected.length === enrollments.length) {
      setSelected([]);
    } else {
      setSelected(enrollments.map((e: any) => e.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleBatchReEnroll = async () => {
    if (!selected.length || !destClass) {
      toast.error("Parâmetros Insuficientes: Selecione alunos e turma de destino");
      return;
    }

    // Proteção de Integridade: Impedir movimentação em lote de MOCK DATA no banco real
    if (!isUUID(destClass)) {
      toast.error("Turma de Destino Inválida: Selecione uma turma real do banco de dados para homologar a rematrícula.");
      return;
    }

    setProcessing(true);
    let successCount = 0;
    let errorCount = 0;

    for (const enrollmentId of selected) {
      // Validação de UUID para cada registro do lote
      if (!isUUID(enrollmentId)) {
        errorCount++;
        continue;
      }

      const enrollment = enrollments?.find((e: any) => e.id === enrollmentId) as any;
      if (!enrollment) continue;

      // 1. Encerrar matrícula anterior (Transferido)
      const { error: closeErr } = await supabase
        .from("enrollments")
        .update({ status: "Transferido" })
        .eq("id", enrollmentId);

      if (closeErr) { 
        errorCount++; 
        continue; 
      }

      // 2. Criar nova matrícula (Matriculado)
      const { error: newErr } = await supabase
        .from("enrollments")
        .insert({
          student_id: enrollment.student_id,
          class_id: destClass,
          status: "Matriculado",
          academic_year: String(new Date().getFullYear())
        });

      if (newErr) { 
        errorCount++; 
      } else { 
        successCount++; 
      }
    }

    logAudit({
      action: "BATCH_REENROLL",
      table_name: "enrollments",
      module: "Matrículas",
      new_values: { count: successCount, dest_class_id: destClass, year: new Date().getFullYear() },
    });

    setProcessing(false);
    setSelected([]);

    if (errorCount > 0) {
      toast.warning(`Protocolo Parcial: ${successCount} homologados, ${errorCount} falhas de integridade detectadas.`);
    } else {
      toast.success(`Matriz Atualizada: ${successCount} alunos rematriculados com sucesso!`);
    }

    queryClient.invalidateQueries({ queryKey: ["reenroll-students"] });
    queryClient.invalidateQueries({ queryKey: ["enrollments-list"] });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden">
        <div className="p-10 bg-primary/5 border-b border-primary/10 flex items-center justify-between relative overflow-hidden">
           <div className="flex items-center gap-8 relative z-10">
              <div className="w-20 h-20 rounded-[2rem] bg-white flex items-center justify-center text-primary shadow-xl border border-primary/10 shrink-0 group-hover:rotate-6 transition-transform">
                 <RefreshCw className="h-10 w-10 animate-sparkle" />
              </div>
              <div>
                 <CardTitle className="text-3xl font-black tracking-tighter text-indigo-950 uppercase leading-none">Progressão em Lote</CardTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-2 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5" /> Rematrícula Federada & Transição de Ciclo
                 </p>
              </div>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-48 w-48 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <CardContent className="p-8 md:p-12 space-y-12">

          <div className="space-y-6 bg-white/50 backdrop-blur-sm p-6 md:p-8 rounded-[2rem] border border-primary/5 shadow-inner">
            <div className="flex items-center gap-4 mb-4 border-b border-primary/10 pb-4">
              <div className="w-10 h-10 rounded-[1rem] bg-amber-500 text-white flex items-center justify-center font-black text-lg shadow-lg">1</div>
              <div>
                 <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest flex items-center gap-2">De onde os alunos vêm e para onde vão?</h3>
                 <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Defina as turmas base (Sincronicidade)</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-3">
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Unidade Escolar Base</Label>
                <Select value={sourceSchool} onValueChange={(v) => { setSourceSchool(v); setSourceClass(""); setSelected([]); }}>
                  <SelectTrigger className="h-14 bg-white border-primary/10 rounded-[1.2rem] font-bold text-xs uppercase px-4 focus:ring-primary/20 shadow-sm transition-all hover:shadow-md">
                    <School className="h-4 w-4 mr-2 text-primary/40" />
                    <SelectValue placeholder="Selecione Unidade" />
                  </SelectTrigger>
                  <SelectContent className="rounded-[1.2rem] border-primary/10 shadow-premium">
                    {schools.map(s => <SelectItem key={s.id} value={s.id} className="text-xs font-bold">{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className={cn("space-y-3 transition-opacity", !sourceSchool && "opacity-50 pointer-events-none")}>
                <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Turma Atual (Origem)</Label>
                <Select value={sourceClass} onValueChange={(v) => { setSourceClass(v); setSelected([]); }}>
                  <SelectTrigger className="h-14 bg-white border-primary/10 rounded-[1.2rem] font-bold text-xs uppercase px-4 focus:ring-primary/20 shadow-sm transition-all hover:shadow-md">
                    <Users className="h-4 w-4 mr-2 text-primary/40" />
                    <SelectValue placeholder="Selecione Turma Origem" />
                  </SelectTrigger>
                  <SelectContent className="rounded-[1.2rem] border-primary/10 shadow-premium">
                    {classes?.map(c => <SelectItem key={c.id} value={c.id} className="text-xs font-bold">{c.name} — {c.grade} ({c.shift})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className={cn("space-y-3 opacity-100 transition-opacity", !sourceClass && "opacity-20 pointer-events-none")}>
                <Label className="text-[10px] font-black text-primary uppercase tracking-widest ml-1">Para qual Turma eles vão?</Label>
                <Select value={destClass} onValueChange={setDestClass}>
                  <SelectTrigger className="h-14 bg-primary/5 border-primary/20 text-primary rounded-[1.2rem] font-black text-xs uppercase px-4 focus:ring-primary/30 shadow-sm transition-all hover:shadow-md">
                    <GraduationCap className="h-4 w-4 mr-2 text-primary" />
                    <SelectValue placeholder="Selecione Turma Destino" />
                  </SelectTrigger>
                  <SelectContent className="rounded-[1.2rem] border-primary/10 shadow-premium">
                    {destOptions.map(c => <SelectItem key={c.id} value={c.id} className="text-xs font-bold">{c.name} — {c.grade} ({c.shift})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {sourceClass && isLoading && (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}</div>
          )}

          {sourceClass && !isLoading && enrollments && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center gap-4 mb-4 border-b border-primary/10 pb-4 mt-8">
                <div className="w-10 h-10 rounded-[1rem] bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-lg">2</div>
                <div className="flex-1">
                   <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest flex items-center gap-2">Escolha quem será transferido</h3>
                   <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Marque os alunos na lista abaixo (Matriz Quântica)</p>
                </div>
                {selected.length > 0 && destClass && (
                  <Button onClick={handleBatchReEnroll} disabled={processing} className="h-14 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-premium hover:shadow-xl transition-all animate-in zoom-in duration-300 focus-visible:ring-2 focus-visible:ring-emerald-500">
                    {processing ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <CheckCircle2 className="h-5 w-5 mr-2" />}
                    Mover {selected.length} Aluno(s) Agora
                  </Button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-primary/5 p-4 rounded-[1.5rem] border border-primary/10 shadow-sm mt-4">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 rounded-full bg-indigo-600/10 flex items-center justify-center text-indigo-600 font-black">
                      {selected.length}
                   </div>
                   <div>
                      <p className="text-sm font-black text-foreground">Aguardando Confirmação</p>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Alunos Selecionados ({selected.length} de {enrollments.length})</p>
                   </div>
                </div>
              </div>

              <div className="rounded-[2rem] border border-primary/10 overflow-hidden bg-white shadow-soft">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead>
                      <tr className="bg-primary/[0.03] border-b border-primary/5">
                        <th className="p-5 w-16 text-center">
                          <Checkbox
                            checked={enrollments.length > 0 && selected.length === enrollments.length}
                            onCheckedChange={toggleAll}
                            className="rounded border-primary/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                          />
                        </th>
                        <th className="p-5 font-black text-[10px] uppercase tracking-widest text-muted-foreground">Discente</th>
                        <th className="p-5 font-black text-[10px] uppercase tracking-widest text-muted-foreground">CPF / INEP</th>
                        <th className="p-5 font-black text-[10px] uppercase tracking-widest text-muted-foreground">Origem Atual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {enrollments.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-12 text-center text-muted-foreground italic font-medium">
                            Esta turma de origem não possui alunos ativos.
                          </td>
                        </tr>
                      )}
                      {enrollments.map((e: any, index: number) => (
                        <tr key={e.id} className={cn("border-b border-primary/5 hover:bg-primary/[0.02] transition-colors", index % 2 === 0 ? 'bg-transparent' : 'bg-primary/[0.01]')}>
                          <td className="p-5 text-center">
                            <Checkbox
                              checked={selected.includes(e.id)}
                              onCheckedChange={() => toggleOne(e.id)}
                              className="rounded border-primary/30 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                            />
                          </td>
                          <td className="p-5 font-bold text-foreground">{e.students?.full_name}</td>
                          <td className="p-5 text-xs text-muted-foreground font-medium uppercase tracking-widest">{e.students?.cpf || "Sem Registro"}</td>
                          <td className="p-5 text-xs">
                            <Badge variant="outline" className="rounded-full px-3 py-1 font-bold bg-white text-[10px] uppercase tracking-widest text-slate-600 border-slate-200">
                              {e.classes?.name} — {e.classes?.grade}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {!sourceClass && (
            <div className="py-20 text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/20">
                <RefreshCw className="h-10 w-10" />
              </div>
              <p className="font-black text-muted-foreground uppercase tracking-[0.2em] text-xs">Aguardando Escolha da Escolinha e Turma (Passo 1).</p>
            </div>
          )}

        </CardContent>
      </Card>
    </div>
  );
}
