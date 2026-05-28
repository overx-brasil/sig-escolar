import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardTitle } from "@/components/ui/card";

import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { BookOpen, Search, GraduationCap, CheckCircle2, Settings2, BookmarkX, BookmarkCheck, ShieldCheck, Sparkles } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import { cn, isUUID } from "@/lib/utils";

export default function DependencyExemptionTab() {
  const queryClient = useQueryClient();
  const [depSearch, setDepSearch] = useState("");
  const [selEnrollment, setSelEnrollment] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const { data: depResults, isLoading: isSearching } = useQuery({
    queryKey: ["dep-search", depSearch], enabled: depSearch.length >= 2,
    queryFn: async () => {
      const { data } = await supabase.from("enrollments").select("id, student_id, class_id, dependency_subjects, exempted_subjects, students(id, full_name, cpf), classes(id, name, grade, education_level, school_id)").eq("status", "Matriculado").limit(10);
      return data?.filter((e: any) => e.students?.full_name?.toLowerCase().includes(depSearch.toLowerCase())) || [];
    },
  });

  const { data: subjects } = useQuery({
    queryKey: ["subjects-all"],
    queryFn: async () => { const { data } = await supabase.from("subjects").select("id, name").eq("is_active", true).order("name"); return data || []; },
  });

  const { data: evalConfig } = useQuery({
    queryKey: ["eval-config-dep", selEnrollment?.classes?.education_level], enabled: !!selEnrollment?.classes?.education_level,
    queryFn: async () => { const { data } = await supabase.from("evaluation_configs").select("*").eq("education_level", selEnrollment.classes.education_level).eq("is_active", true).maybeSingle(); return data; },
  });

  const toggleSubject = async (type: "dependency_subjects" | "exempted_subjects", subjectId: string) => {
    if (!selEnrollment) return;

    // Proteção de Integridade: Impedir alteração de MOCK DATA no banco real
    if (!isUUID(selEnrollment.id)) {
      toast.error("Vínculo de Demonstração: Não é possível alterar a matriz curricular de um registro fictício.");
      return;
    }

    const current: string[] = selEnrollment[type] || [];
    const updated = current.includes(subjectId) ? current.filter(s => s !== subjectId) : [...current, subjectId];
    
    if (type === "dependency_subjects" && evalConfig?.max_dependencies && updated.length > evalConfig.max_dependencies) { 
      toast.error(`Regimento SMED: Máximo de ${evalConfig.max_dependencies} dependências permitidas.`); 
      return; 
    }

    setSaving(true);
    const { error } = await supabase
      .from("enrollments")
      .update({ [type]: updated } as any)
      .eq("id", selEnrollment.id);
    
    setSaving(false);
    
    if (error) { 
      toast.error("Falha na Sincronização: " + error.message); 
      return; 
    }

    setSelEnrollment({ ...selEnrollment, [type]: updated });
    logAudit({ 
      action: "UPDATE", 
      table_name: "enrollments", 
      record_id: selEnrollment.id, 
      module: "Matrículas", 
      new_values: { [type]: updated } 
    });
    toast.success("Matriz Curricular Homologada!");
    queryClient.invalidateQueries({ queryKey: ["dep-search"] });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden" data-tour="btn-dispensa">
        <div className="p-10 bg-primary/5 border-b border-primary/10 flex items-center justify-between relative overflow-hidden">
           <div className="flex items-center gap-8 relative z-10">
              <div className="w-20 h-20 rounded-[2rem] bg-white flex items-center justify-center text-primary shadow-xl border border-primary/10 shrink-0 group-hover:rotate-6 transition-transform">
                 <BookOpen className="h-10 w-10 animate-sparkle" />
              </div>
              <div>
                 <CardTitle className="text-3xl font-black tracking-tighter text-indigo-950 uppercase leading-none">Matriz Individual</CardTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-2 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5" /> Gestão de Dependências e Dispensas Federadas
                 </p>
              </div>
           </div>
           <Sparkles className="absolute -right-12 -top-12 h-48 w-48 text-primary/5 group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        <CardContent className="p-8 md:p-12 space-y-12">
          {/* STEP 1 */}
          <div className="space-y-6">
            <div className="flex items-center gap-4 border-b border-primary/10 pb-4">
              <div className="w-10 h-10 rounded-[1rem] bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-lg">1</div>
              <div>
                 <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest">Qual aluno vamos organizar?</h3>
                 <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Localize o histórico do aluno na base quântica.</p>
              </div>
            </div>
            
            <div className="relative group mx-2">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
              <Input 
                 placeholder="Digite o nome do aluno matriculado..." 
                 value={depSearch} 
                 onChange={e => { setDepSearch(e.target.value); setSelEnrollment(null); }} 
                 className="h-16 pl-14 bg-white border-primary/10 focus:ring-primary/20 rounded-[1.5rem] font-bold text-sm shadow-sm transition-all focus:shadow-md" 
              />
            </div>

            {depResults && depSearch.length >= 2 && !selEnrollment && (
              <div className="mx-2 bg-white rounded-2xl border border-primary/10 shadow-lg max-h-60 overflow-y-auto z-10 relative scrollbar-hide">
                {depResults.map((e: any) => (
                  <div key={e.id} className="p-4 border-b border-primary/5 hover:bg-primary/[0.03] cursor-pointer transition-colors group flex items-center gap-4" onClick={() => { setSelEnrollment(e); setDepSearch(e.students?.full_name); }}>
                    <div className="w-10 h-10 rounded-xl bg-primary/5 text-primary/40 flex items-center justify-center shrink-0 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                       <GraduationCap className="h-5 w-5" />
                    </div>
                    <div>
                       <p className="font-black text-sm text-foreground">{e.students?.full_name}</p>
                       <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">{e.classes?.name} — {e.classes?.grade}</p>
                    </div>
                  </div>
                ))}
                {!depResults.length && (
                  <div className="p-8 text-center text-muted-foreground font-medium italic">Nenhum aluno localizado em turmas ativas.</div>
                )}
              </div>
            )}

            {selEnrollment && (
              <div className="mx-2 p-6 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 flex flex-col sm:flex-row items-center gap-4 animate-in fade-in slide-in-from-top-2 text-center sm:text-left">
                 <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0 text-indigo-600">
                    <CheckCircle2 className="h-6 w-6" />
                 </div>
                 <div className="flex-1">
                    <p className="font-black text-indigo-900 text-sm">{selEnrollment.students?.full_name}</p>
                    <p className="text-[10px] font-bold text-indigo-700/60 uppercase tracking-widest mt-0.5">Turma Ref: {selEnrollment.classes?.name} ({selEnrollment.classes?.grade})</p>
                 </div>
                 <Button variant="ghost" size="sm" onClick={() => { setSelEnrollment(null); setDepSearch(""); }} className="text-xs font-black uppercase text-indigo-600 hover:text-indigo-700 hover:bg-indigo-100 rounded-xl">Mudar Aluno</Button>
              </div>
            )}
          </div>

          {/* STEP 2 */}
          <div className={cn("space-y-6 transition-opacity duration-500", !selEnrollment && "opacity-30 pointer-events-none")}>
            <div className="flex items-center gap-4 mb-4 border-b border-primary/10 pb-4 mt-8">
              <div className="w-10 h-10 rounded-[1rem] bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-lg">2</div>
              <div>
                 <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest">O que o aluno deve ou foi dispensado?</h3>
                 <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Parametrização Disciplinar (Sincronicidade)</p>
              </div>
            </div>

            {selEnrollment && subjects && (
              <div className="space-y-8 mx-2 mt-4">
                 <div className="flex items-center gap-4 bg-muted/20 p-4 rounded-xl border border-primary/5">
                    <Settings2 className="h-5 w-5 text-muted-foreground" />
                    <div>
                        <p className="text-xs font-black text-foreground uppercase tracking-widest">Regimento Escolar</p>
                        <p className="text-[10px] font-bold text-muted-foreground">O limite de dependências do nível <b className="text-primary">{selEnrollment.classes?.education_level}</b> é de <b>{evalConfig?.max_dependencies || "Ilimitado"} disciplina(s)</b>.</p>
                    </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                       <h4 className="text-[10px] font-black text-rose-600 uppercase tracking-widest flex items-center gap-2 border-b border-rose-500/10 pb-2">
                          <BookmarkX className="h-4 w-4" /> Dependências Acumuladas
                       </h4>
                       <div className="grid grid-cols-1 gap-2 bg-rose-500/5 p-4 rounded-2xl border border-rose-500/10">
                         {subjects.map(sub => {
                           const isDep = (selEnrollment.dependency_subjects || []).includes(sub.id);
                           return (
                             <Label key={sub.id} className={cn("flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all hover:bg-white hover:shadow-sm", isDep ? "border-rose-500/30 bg-white shadow-sm" : "border-transparent")}>
                               <Checkbox 
                                 checked={isDep} 
                                 onCheckedChange={() => toggleSubject("dependency_subjects", sub.id)} 
                                 disabled={saving}
                                 className="data-[state=checked]:bg-rose-500 data-[state=checked]:border-rose-500 rounded text-white" 
                               />
                               <span className={cn("text-xs font-black uppercase", isDep ? "text-rose-700" : "text-muted-foreground")}>{sub.name}</span>
                             </Label>
                           );
                         })}
                       </div>
                    </div>

                    <div className="space-y-4">
                       <h4 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-2 border-b border-emerald-500/10 pb-2">
                          <BookmarkCheck className="h-4 w-4" /> Dispensas Legais
                       </h4>
                       <div className="grid grid-cols-1 gap-2 bg-emerald-500/5 p-4 rounded-2xl border border-emerald-500/10">
                         {subjects.map(sub => {
                           const isEx = (selEnrollment.exempted_subjects || []).includes(sub.id);
                           return (
                             <Label key={sub.id} className={cn("flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all hover:bg-white hover:shadow-sm", isEx ? "border-emerald-500/30 bg-white shadow-sm" : "border-transparent")}>
                               <Checkbox 
                                 checked={isEx} 
                                 onCheckedChange={() => toggleSubject("exempted_subjects", sub.id)} 
                                 disabled={saving}
                                 className="data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500 rounded text-white" 
                               />
                               <span className={cn("text-xs font-black uppercase", isEx ? "text-emerald-700" : "text-muted-foreground")}>{sub.name}</span>
                             </Label>
                           );
                         })}
                       </div>
                    </div>
                 </div>

                 <div className="bg-emerald-500/10 text-emerald-800 p-5 rounded-2xl border border-emerald-500/20 text-xs font-bold flex items-center gap-4 mt-4 shadow-sm" role="alert" aria-live="polite">
                    <div className="relative flex items-center justify-center h-8 w-8">
                       <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-50"></span>
                       <CheckCircle2 className="relative h-6 w-6 text-emerald-600" />
                    </div>
                    <div>
                       <p className="font-black text-sm uppercase tracking-widest text-emerald-900">Salvo Automaticamente!</p>
                       <p className="text-[11px] mt-1 opacity-80">Por conta da Sincronia Quântica, você não precisa procurar um botão de "Salvar". Basta marcar a caixinha que tudo estará seguro.</p>
                    </div>
                 </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
