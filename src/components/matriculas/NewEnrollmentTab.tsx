import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { toast } from "sonner";
import { Search, Loader2, UserPlus, CheckCircle2, GraduationCap, School, ShieldCheck, Sparkles } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import { cn, isUUID } from "@/lib/utils";

interface Props { schools: any[] }

export default function NewEnrollmentTab({ schools }: Props) {
  const queryClient = useQueryClient();
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [enrollSchool, setEnrollSchool] = useState("");
  const [enrollClass, setEnrollClass] = useState("");
  const [enrollSaving, setEnrollSaving] = useState(false);

  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ["student-search", studentSearch], enabled: studentSearch.length >= 2,
    queryFn: async () => { const { data } = await supabase.from("students").select("id, full_name, cpf, school_id, schools(name)").or(`full_name.ilike.%${studentSearch}%,cpf.ilike.%${studentSearch}%`).eq("situation", "Ativo").limit(10); return data || []; },
  });

  const { data: availableClasses } = useQuery({
    queryKey: ["classes-for-school", enrollSchool], enabled: !!enrollSchool,
    queryFn: async () => { const { data } = await supabase.from("classes").select("*").eq("school_id", enrollSchool).eq("is_active", true).order("name"); return data || []; },
  });

  const handleEnroll = async () => {
    if (!selectedStudent || !enrollClass) { 
      toast.error("Parâmetros Insuficientes: Selecione aluno e turma"); 
      return; 
    }

    // Proteção de Integridade: Impedir salvamento de MOCK DATA no banco real
    if (!isUUID(selectedStudent.id)) {
      toast.error("Conflito de Identidade: O aluno selecionado é um Registro de Demonstração e não pode ser matriculado no banco de dados oficial.");
      return;
    }
    if (!isUUID(enrollClass)) {
      toast.error("Turma Inválida: Selecione uma turma real do banco de dados.");
      return;
    }

    setEnrollSaving(true);
    const { error } = await supabase
      .from("enrollments")
      .insert({ 
        student_id: selectedStudent.id, 
        class_id: enrollClass, 
        status: "Matriculado",
        academic_year: String(new Date().getFullYear())
      });
    
    setEnrollSaving(false);
    
    if (error) { 
      if (error.message.includes("duplicate")) {
        toast.error("Vínculo Duplicado: Este aluno já possui matrícula ativa nesta unidade."); 
      } else {
        toast.error("Falha na Transação: " + error.message); 
      }
    } else {
      toast.success("Protocolo Matrícula Homologado!");
      logAudit({ 
        action: "INSERT", 
        table_name: "enrollments", 
        module: "Matrículas", 
        new_values: { 
          student_id: selectedStudent.id, 
          student_name: selectedStudent.full_name, 
          class_id: enrollClass, 
          status: "Matriculado" 
        } 
      });
      setSelectedStudent(null); 
      setStudentSearch(""); 
      setEnrollClass("");
      queryClient.invalidateQueries({ queryKey: ["enrollments-list"] });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden">
        <div className="p-10 bg-primary/5 border-b border-primary/10 flex items-center justify-between relative overflow-hidden">
           <div className="flex items-center gap-8 relative z-10">
              <div className="w-20 h-20 rounded-[2rem] bg-white flex items-center justify-center text-primary shadow-xl border border-primary/10 shrink-0 group-hover:rotate-6 transition-transform">
                 <UserPlus className="h-10 w-10 animate-sparkle" />
              </div>
              <div>
                 <CardTitle className="text-3xl font-black tracking-tighter text-indigo-950 uppercase leading-none">Protocolo de Admissão</CardTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-2 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5" /> Identificação Federada & Matrícula Descentralizada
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
                 <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest">Quem vamos matricular?</h3>
                 <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Localize o estudante na base</p>
              </div>
            </div>
            
            <div className="relative group mx-2">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
              <Input 
                 placeholder="Digite o nome completo ou CPF/INEP..." 
                 value={studentSearch} 
                 onChange={e => { setStudentSearch(e.target.value); setSelectedStudent(null); }} 
                 className="h-16 pl-14 bg-white border-primary/10 focus:ring-primary/20 rounded-[1.5rem] font-bold text-sm shadow-sm transition-all focus:shadow-md" 
              />
              {isSearching && <Loader2 className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary animate-spin" />}
            </div>

            {searchResults && studentSearch.length >= 2 && !selectedStudent && (
              <div className="mx-2 bg-white rounded-2xl border border-primary/10 shadow-lg max-h-60 overflow-y-auto z-10 relative scrollbar-hide">
                {searchResults.map(s => (
                  <div key={s.id} className="p-4 border-b border-primary/5 hover:bg-primary/[0.03] cursor-pointer transition-colors group flex items-center gap-4" onClick={() => { setSelectedStudent(s); setStudentSearch(s.full_name); }}>
                    <div className="w-10 h-10 rounded-xl bg-primary/5 text-primary/40 flex items-center justify-center shrink-0 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                       <GraduationCap className="h-5 w-5" />
                    </div>
                    <div>
                       <p className="font-black text-sm text-foreground">{s.full_name}</p>
                       <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">{s.cpf || "Sem CPF"} • {(s as any).schools?.name || "Sem Vínculo Anterior"}</p>
                    </div>
                  </div>
                ))}
                {!searchResults.length && (
                  <div className="p-8 text-center text-muted-foreground font-medium italic">Nenhum aluno ativo encontrado com estes dados.</div>
                )}
              </div>
            )}

            {selectedStudent && (
              <div className="mx-2 p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 flex items-center gap-4 animate-in fade-in slide-in-from-top-2">
                 <CheckCircle2 className="h-8 w-8 text-emerald-500 shrink-0" />
                 <div>
                    <p className="font-black text-emerald-900 text-sm">{selectedStudent.full_name}</p>
                    <p className="text-[10px] font-bold text-emerald-700/60 uppercase tracking-widest mt-0.5">Discente Selecionado e Verificado</p>
                 </div>
                 <Button variant="ghost" size="sm" onClick={() => { setSelectedStudent(null); setStudentSearch(""); }} className="ml-auto text-xs font-black uppercase text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl">Trocar</Button>
              </div>
            )}
          </div>

          {/* STEP 2 */}
          <div className={cn("space-y-6 transition-opacity duration-500", !selectedStudent && "opacity-40 pointer-events-none")}>
            <div className="flex items-center gap-4 mb-4 border-b border-primary/10 pb-4 mt-8">
              <div className="w-10 h-10 rounded-[1rem] bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-lg">2</div>
              <div>
                 <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest">Onde ele vai estudar?</h3>
                 <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Estabeleça o Vínculo Quântico</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mx-2">
              <div className="space-y-3">
                 <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Unidade Escolar</Label>
                 <Select value={enrollSchool} onValueChange={v => { setEnrollSchool(v); setEnrollClass(""); }}>
                    <SelectTrigger className="h-14 bg-white border-primary/10 rounded-[1.2rem] font-bold text-xs uppercase px-4 focus:ring-primary/20 shadow-sm">
                       <School className="h-4 w-4 mr-2 text-primary/40" />
                       <SelectValue placeholder="Selecione a Unidade" />
                    </SelectTrigger>
                    <SelectContent className="rounded-[1.2rem] border-primary/10 shadow-premium">
                       {schools?.map(s => <SelectItem key={s.id} value={s.id} className="text-xs font-bold">{s.name}</SelectItem>)}
                    </SelectContent>
                 </Select>
              </div>

              <div className={cn("space-y-3 transition-opacity", !enrollSchool && "opacity-50 pointer-events-none")}>
                 <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Turma Destino</Label>
                 <Select value={enrollClass} onValueChange={setEnrollClass}>
                    <SelectTrigger className="h-14 bg-white border-primary/10 rounded-[1.2rem] font-bold text-xs uppercase px-4 focus:ring-primary/20 shadow-sm">
                       <GraduationCap className="h-4 w-4 mr-2 text-primary/40" />
                       <SelectValue placeholder="Selecione a Turma" />
                    </SelectTrigger>
                    <SelectContent className="rounded-[1.2rem] border-primary/10 shadow-premium">
                       {availableClasses?.map(c => <SelectItem key={c.id} value={c.id} className="text-xs font-bold">{c.name} — {c.grade}</SelectItem>)}
                    </SelectContent>
                 </Select>
              </div>
            </div>

            <div className="pt-8 mx-2">
              <Button 
                onClick={handleEnroll} 
                disabled={enrollSaving || !enrollClass || !selectedStudent} 
                className="w-full h-16 text-xs bg-emerald-500 hover:bg-emerald-600 text-white rounded-[2rem] font-black uppercase tracking-widest shadow-premium hover:shadow-2xl transition-all"
              >
                 {enrollSaving ? (
                    <><Loader2 className="h-5 w-5 mr-3 animate-spin" /> Efetivando Matrícula no Educacenso...</>
                 ) : (
                    <><CheckCircle2 className="h-5 w-5 mr-3" /> Concluir e Registar Vínculo</>
                 )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
