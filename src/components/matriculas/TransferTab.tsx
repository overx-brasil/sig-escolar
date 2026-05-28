import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowRightLeft, Search, Loader2, CheckCircle2, GraduationCap, School, ShieldCheck, Sparkles } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import { cn, isUUID } from "@/lib/utils";

interface Props { schools: any[] }

export default function TransferTab({ schools }: Props) {
  const queryClient = useQueryClient();
  const [transferStudent, setTransferStudent] = useState<any>(null);
  const [transferSearch, setTransferSearch] = useState("");
  const [destSchool, setDestSchool] = useState("");
  const [destClass, setDestClass] = useState("");
  const [transferSaving, setTransferSaving] = useState(false);

  const { data: transferResults, isLoading: isSearching } = useQuery({
    queryKey: ["transfer-search", transferSearch], enabled: transferSearch.length >= 2,
    queryFn: async () => { const { data } = await supabase.from("students").select("id, full_name, cpf, school_id, schools(name)").or(`full_name.ilike.%${transferSearch}%,cpf.ilike.%${transferSearch}%`).eq("situation", "Ativo").limit(10); return data || []; },
  });

  const { data: destClasses } = useQuery({
    queryKey: ["classes-for-school", destSchool], enabled: !!destSchool,
    queryFn: async () => { const { data } = await supabase.from("classes").select("*").eq("school_id", destSchool).eq("is_active", true).order("name"); return data || []; },
  });

  const handleTransfer = async () => {
    if (!transferStudent || !destClass) { 
      toast.error("Parâmetros Insuficientes: Selecione aluno e turma de destino"); 
      return; 
    }

    // Proteção de Integridade: Impedir movimentação de MOCK DATA no banco real
    if (!isUUID(transferStudent.id)) {
      toast.error("Conflito de Identidade: O aluno selecionado é um Registro de Demonstração e não pode ser transferido no sistema oficial.");
      return;
    }
    if (!isUUID(destSchool) || !isUUID(destClass)) {
      toast.error("Destino Inválido: Selecione uma unidade e turma reais do banco de dados.");
      return;
    }

    setTransferSaving(true);
    
    // 1. Atualizar matrícula anterior para Transferido
    await supabase
      .from("enrollments")
      .update({ status: "Transferido" })
      .eq("student_id", transferStudent.id)
      .eq("status", "Matriculado");
    
    // 2. Atualizar vínculo de escola do aluno
    await supabase
      .from("students")
      .update({ school_id: destSchool })
      .eq("id", transferStudent.id);
    
    // 3. Criar nova matrícula na escola de destino
    const { error } = await supabase
      .from("enrollments")
      .insert({ 
        student_id: transferStudent.id, 
        class_id: destClass, 
        status: "Matriculado",
        academic_year: String(new Date().getFullYear())
      });
    
    setTransferSaving(false);
    
    if (error) {
      toast.error("Falha na Transação: " + error.message);
    } else {
      toast.success("Transferência de Unidade Homologada!");
      logAudit({ 
        action: "UPDATE", 
        table_name: "enrollments", 
        module: "Matrículas", 
        old_values: { 
          student_name: transferStudent.full_name, 
          school: (transferStudent as any).schools?.name 
        }, 
        new_values: { 
          student_id: transferStudent.id, 
          dest_school_id: destSchool, 
          dest_class_id: destClass, 
          status: "Transferido" 
        } 
      });
      setTransferStudent(null); 
      setTransferSearch(""); 
      setDestSchool(""); 
      setDestClass("");
      queryClient.invalidateQueries({ queryKey: ["enrollments-list"] });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[3rem] overflow-hidden">
        <div className="p-10 bg-primary/5 border-b border-primary/10 flex items-center justify-between relative overflow-hidden">
           <div className="flex items-center gap-8 relative z-10">
              <div className="w-20 h-20 rounded-[2rem] bg-white flex items-center justify-center text-primary shadow-xl border border-primary/10 shrink-0 group-hover:rotate-6 transition-transform">
                 <ArrowRightLeft className="h-10 w-10 animate-sparkle" />
              </div>
              <div>
                 <CardTitle className="text-3xl font-black tracking-tighter text-indigo-950 uppercase leading-none">Movimentação Acadêmica</CardTitle>
                 <p className="text-[10px] text-primary font-black uppercase tracking-widest mt-2 flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5" /> Transferência Federada & Gestão de Vagas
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
                 <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest">Qual aluno será transferido?</h3>
                 <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Localize na base quântica</p>
              </div>
            </div>
            
            <div className="relative group mx-2">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary/40 group-focus-within:text-primary transition-all" />
              <Input 
                 placeholder="Digite o nome completo ou CPF do aluno..." 
                 value={transferSearch} 
                 onChange={e => { setTransferSearch(e.target.value); setTransferStudent(null); }} 
                 className="h-16 pl-14 bg-white border-primary/10 focus:ring-primary/20 rounded-[1.5rem] font-bold text-sm shadow-sm transition-all focus:shadow-md" 
              />
              {isSearching && <Loader2 className="absolute right-6 top-1/2 -translate-y-1/2 h-5 w-5 text-primary animate-spin" />}
            </div>

            {transferResults && transferSearch.length >= 2 && !transferStudent && (
              <div className="mx-2 bg-white rounded-2xl border border-primary/10 shadow-lg max-h-60 overflow-y-auto z-10 relative scrollbar-hide">
                {transferResults.map(s => (
                  <div key={s.id} className="p-4 border-b border-primary/5 hover:bg-primary/[0.03] cursor-pointer transition-colors group flex items-center gap-4" onClick={() => { setTransferStudent(s); setTransferSearch(s.full_name); }}>
                    <div className="w-10 h-10 rounded-xl bg-primary/5 text-primary/40 flex items-center justify-center shrink-0 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                       <GraduationCap className="h-5 w-5" />
                    </div>
                    <div>
                       <p className="font-black text-sm text-foreground">{s.full_name}</p>
                       <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">{(s as any).schools?.name || "Sem Vínculo Anterior"}</p>
                    </div>
                  </div>
                ))}
                {!transferResults.length && (
                  <div className="p-8 text-center text-muted-foreground font-medium italic">Nenhum aluno ativo encontrado para transferência.</div>
                )}
              </div>
            )}

            {transferStudent && (
              <div className="mx-2 p-6 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 flex flex-col sm:flex-row items-center gap-4 animate-in fade-in slide-in-from-top-2 text-center sm:text-left">
                 <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0 text-indigo-600">
                    <CheckCircle2 className="h-6 w-6" />
                 </div>
                 <div className="flex-1">
                    <p className="font-black text-indigo-900 text-sm">{transferStudent.full_name}</p>
                    <p className="text-[10px] font-bold text-indigo-700/60 uppercase tracking-widest mt-0.5">Origem: {(transferStudent as any).schools?.name || "N/A"}</p>
                 </div>
                 <Button variant="ghost" size="sm" onClick={() => { setTransferStudent(null); setTransferSearch(""); setDestSchool(""); setDestClass(""); }} className="text-xs font-black uppercase text-indigo-600 hover:text-indigo-700 hover:bg-indigo-100 rounded-xl">Mudar Aluno</Button>
              </div>
            )}
          </div>

          {/* STEP 2 */}
          <div className={cn("space-y-6 transition-opacity duration-500", !transferStudent && "opacity-40 pointer-events-none")}>
            <div className="flex items-center gap-4 mb-4 border-b border-primary/10 pb-4 mt-8">
              <div className="w-10 h-10 rounded-[1rem] bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-lg">2</div>
              <div>
                 <h3 className="text-sm font-black text-indigo-950 uppercase tracking-widest">Para onde ele vai?</h3>
                 <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Ensalamento de Destino (Matriz)</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mx-2">
              <div className="space-y-3">
                 <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Escola de Destino</Label>
                 <Select value={destSchool} onValueChange={v => { setDestSchool(v); setDestClass(""); }}>
                    <SelectTrigger className="h-14 bg-white border-primary/10 rounded-[1.2rem] font-bold text-xs uppercase px-4 focus:ring-primary/20 shadow-sm">
                       <School className="h-4 w-4 mr-2 text-primary/40" />
                       <SelectValue placeholder="Selecione a Destino" />
                    </SelectTrigger>
                    <SelectContent className="rounded-[1.2rem] border-primary/10 shadow-premium">
                       {schools?.map(s => <SelectItem key={s.id} value={s.id} className="text-xs font-bold">{s.name}</SelectItem>)}
                    </SelectContent>
                 </Select>
              </div>

              <div className={cn("space-y-3 transition-opacity", !destSchool && "opacity-50 pointer-events-none")}>
                 <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-1">Turma de Destino</Label>
                 <Select value={destClass} onValueChange={setDestClass}>
                    <SelectTrigger className="h-14 bg-white border-primary/10 rounded-[1.2rem] font-bold text-xs uppercase px-4 focus:ring-primary/20 shadow-sm">
                       <GraduationCap className="h-4 w-4 mr-2 text-primary/40" />
                       <SelectValue placeholder="Selecione a Turma" />
                    </SelectTrigger>
                    <SelectContent className="rounded-[1.2rem] border-primary/10 shadow-premium">
                       {destClasses?.map(c => <SelectItem key={c.id} value={c.id} className="text-xs font-bold">{c.name} — {c.grade}</SelectItem>)}
                    </SelectContent>
                 </Select>
              </div>
            </div>

            <div className="pt-8 mx-2">
              <Button 
                onClick={handleTransfer} 
                disabled={transferSaving || !destClass || !transferStudent} 
                className="w-full h-16 text-xs bg-emerald-500 hover:bg-emerald-600 text-white rounded-[2rem] font-black uppercase tracking-widest shadow-premium hover:shadow-2xl transition-all focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
              >
                 {transferSaving ? (
                    <><Loader2 className="h-5 w-5 mr-3 animate-spin" /> Processando Movimentação...</>
                 ) : (
                    <><ArrowRightLeft className="h-5 w-5 mr-3" /> Confirmar Transferência</>
                 )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
