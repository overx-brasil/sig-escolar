import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { Search, CheckCircle, XCircle, Clock, Users, GraduationCap, UserCheck, ChevronDown, School, Link2, Paintbrush, Sparkles, ShieldCheck, ClipboardList, LayoutDashboard, FileBarChart } from "lucide-react";
import { logAudit } from "@/lib/auditLog";
import { useAuth } from "@/contexts/AuthContext";
import { isMasterRole } from "@/lib/roleHelpers";
import LandingPageEditor from "@/components/landing-editor/LandingPageEditor";
import { PageTransition } from "@/components/ui/page-transition";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { cadunicoService, type CadUnicoResponse } from "@/services/gov/cadunicoService";

const statusColors: Record<string, string> = {
  Aguardando: "bg-amber-500 hover:bg-amber-600 text-white border-none",
  Chamado: "bg-emerald-500 hover:bg-emerald-600 text-white border-none",
  Matriculado: "bg-primary hover:bg-primary-dark text-white border-none",
  Indeferido: "bg-rose-500 hover:bg-rose-600 text-white border-none",
  Desistente: "bg-slate-400 hover:bg-slate-500 text-white border-none"
};

function VacancyPanel({ schools, classes, enrollments }: {schools: any[];classes: any[];enrollments: any[];}) {
  const enrollmentsByClass: Record<string, number> = {};
  enrollments.forEach((e) => {
    if (e.status === "Matriculado") {
      enrollmentsByClass[e.class_id] = (enrollmentsByClass[e.class_id] || 0) + 1;
    }
  });

  const schoolData = schools.map((school) => {
    const schoolClasses = classes.filter((c) => c.school_id === school.id);
    const totalMax = schoolClasses.reduce((s, c) => s + (c.max_students || 30), 0);
    const totalEnrolled = schoolClasses.reduce((s, c) => s + (enrollmentsByClass[c.id] || 0), 0);
    return { ...school, classes: schoolClasses, totalMax, totalEnrolled, available: totalMax - totalEnrolled };
  });

  return (
    <div className="space-y-4">
      {schoolData.map((school) =>
        <Collapsible key={school.id} className="group">
          <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-3xl overflow-hidden transition-all group-data-[state=open]:shadow-2xl">
            <CollapsibleTrigger className="w-full">
              <CardContent className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary transition-transform group-hover:scale-110">
                    <School className="h-6 w-6" />
                  </div>
                  <div className="text-left">
                    <p className="text-base font-black text-foreground tracking-tight">{school.name}</p>
                    <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mt-1">{school.classes.length} unidades de ensino</p>
                  </div>
                </div>
                <div className="flex items-center gap-8">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-black text-foreground">{school.totalEnrolled} / {school.totalMax}</p>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">{school.available} vagas restantes</p>
                  </div>
                  <div className="w-32 space-y-1.5 hidden md:block">
                    <Progress value={school.totalMax > 0 ? (school.totalEnrolled / school.totalMax) * 100 : 0} className="h-1.5 bg-muted" />
                  </div>
                  <div className="w-10 h-10 rounded-full hover:bg-primary/5 flex items-center justify-center transition-colors">
                    <ChevronDown className="h-5 w-5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                  </div>
                </div>
              </CardContent>
            </CollapsibleTrigger>
            <CollapsibleContent className="animate-in slide-in-from-top-2 duration-300">
              <div className="px-6 pb-6 pt-2">
                <div className="rounded-2xl border border-primary/5 overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="p-3 text-left font-bold text-muted-foreground">Turma</th>
                        <th className="p-3 text-left font-bold text-muted-foreground">Série</th>
                        <th className="p-3 text-left font-bold text-muted-foreground">Turno</th>
                        <th className="p-3 text-center font-bold text-muted-foreground">Matriculados</th>
                        <th className="p-3 text-center font-bold text-muted-foreground">Vagas</th>
                        <th className="p-3 text-center font-bold text-muted-foreground">Ocupação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {school.classes.map((c: any) => {
                        const enrolled = enrollmentsByClass[c.id] || 0;
                        const max = c.max_students || 30;
                        const pct = Math.round((enrolled / max) * 100);
                        const available = max - enrolled;
                        return (
                          <tr key={c.id} className="border-t border-primary/5 hover:bg-primary/[0.02] transition-colors">
                            <td className="p-3 font-bold text-foreground">{c.name}</td>
                            <td className="p-3 font-medium">{c.grade}</td>
                            <td className="p-3 font-medium">{c.shift}</td>
                            <td className="p-3 text-center font-bold">{enrolled}</td>
                            <td className="p-3 text-center">
                              <Badge className={cn(
                                "rounded-full px-2 py-0 h-5 text-[10px] font-black uppercase shadow-sm",
                                available <= 0 ? "bg-rose-500 text-white" : available <= 5 ? "bg-amber-500 text-white" : "bg-emerald-500 text-white"
                              )}>
                                {available}
                              </Badge>
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-3">
                                <Progress value={pct} className="h-1.5 flex-1" />
                                <span className={cn("text-[10px] font-black w-8 text-right", pct >= 100 ? "text-rose-600" : "text-muted-foreground")}>{pct}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {school.classes.length === 0 && (
                        <tr><td colSpan={6} className="p-8 text-center text-muted-foreground font-medium italic">Nenhuma turma ativa vinculada</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </CollapsibleContent>
          </Card>
        </Collapsible>
      )}
      {schoolData.length === 0 && (
        <div className="py-20 flex flex-col items-center justify-center text-muted-foreground gap-4">
           <School className="h-12 w-12 opacity-20" />
           <p className="text-sm font-medium">Nenhuma unidade de ensino localizada</p>
        </div>
      )}
    </div>
  );
}

function RequestDetailRow({ r, onApprove, onReject }: {r: any;onApprove: () => void;onReject: () => void;}) {
  const [open, setOpen] = useState(false);
  const [isConsulting, setIsConsulting] = useState(false);
  const [cadData, setCadData] = useState<CadUnicoResponse | null>(null);

  const handleConsultCadUnico = async () => {
    if (!r.student_cpf) {
      toast.error("CPF do aluno é necessário para consulta.");
      return;
    }
    try {
      setIsConsulting(true);
      const data = await cadunicoService.consult(r.student_cpf);
      if (data) {
        setCadData(data);
        toast.success("Indicadores do CadÚnico obtidos!");
      } else {
        toast.error("CPF não localizado na base do CadÚnico.");
      }
    } catch (err) {
      toast.error("Erro na consulta do CadÚnico.");
    } finally {
      setIsConsulting(false);
    }
  };

  return (
    <Collapsible open={open} onOpenChange={setOpen} asChild>
      <>
        <tr className={cn("border-b border-primary/5 transition-colors group", open ? "bg-primary/[0.03]" : "hover:bg-primary/[0.01]")}>
          <td className="p-4 font-mono text-[10px] font-bold text-primary/70">{r.protocol}</td>
          <td className="p-4">
             <div className="flex flex-col">
                <span className="font-bold text-foreground">{r.student_name}</span>
                {r.has_special_needs && (
                  <div className="flex items-center gap-1 mt-1">
                     <Badge variant="outline" className="bg-primary/5 text-primary border-primary/10 rounded-full px-1.5 py-0 h-4 text-[8px] font-black uppercase tracking-tighter">♿ PcD</Badge>
                  </div>
                )}
             </div>
          </td>
          <td className="p-4 font-medium text-xs">{r.desired_grade}</td>
          <td className="p-4 hidden md:table-cell font-medium text-xs text-muted-foreground">{r.desired_shift}</td>
          <td className="p-4 hidden md:table-cell">
             <div className="flex items-center gap-2">
                <School className="h-3.5 w-3.5 text-primary/50" />
                <span className="font-bold text-xs truncate max-w-[150px]">{(r as any).schools?.name || "—"}</span>
             </div>
          </td>
          <td className="p-4">
             <Badge className={cn("rounded-full px-2 py-0.5 h-5 text-[9px] font-black uppercase tracking-tighter shadow-sm", statusColors[r.status || "Aguardando"])}>
                {r.status}
             </Badge>
          </td>
          <td className="p-4 text-right">
            <div className="flex gap-2 items-center justify-end">
              {r.status === "Aguardando" && (
                <>
                  <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors shadow-sm" onClick={onApprove} title="Chamar para matrícula">
                    <CheckCircle className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors shadow-sm" onClick={onReject} title="Indeferir solicitação">
                    <XCircle className="h-4 w-4" />
                  </Button>
                </>
              )}
              {r.status === "Chamado" && (
                <Button size="sm" className="h-8 bg-primary rounded-lg font-bold text-[10px] uppercase tracking-widest px-3 shadow-sm active:scale-95 transition-all" onClick={onApprove}>
                  Confirmar Matrícula
                </Button>
              )}
              <CollapsibleTrigger asChild>
                <Button size="icon" variant="ghost" className={cn("h-8 w-8 rounded-lg text-muted-foreground hover:bg-muted transition-all", open && "bg-muted")}>
                  <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", open && "rotate-180")} />
                </Button>
              </CollapsibleTrigger>
            </div>
          </td>
        </tr>
        <CollapsibleContent asChild>
          <tr className="bg-primary/[0.015] border-b border-primary/5">
            <td colSpan={7} className="p-6">
               <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                       <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Users className="h-3.5 w-3.5" />
                       </div>
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-primary">Dados do Aluno</h4>
                    </div>
                    <div className="space-y-2 text-xs font-medium">
                       <p className="flex justify-between"><span className="text-muted-foreground">CPF:</span> <span>{r.student_cpf || "Não informado"}</span></p>
                       <p className="flex justify-between"><span className="text-muted-foreground">Nascimento:</span> <span>{r.student_birth_date ? new Date(r.student_birth_date + "T12:00:00").toLocaleDateString("pt-BR") : "N/I"}</span></p>
                       <p className="flex justify-between"><span className="text-muted-foreground">Gênero:</span> <span className="capitalize">{r.student_gender || "N/I"}</span></p>
                    </div>
                    {r.has_special_needs && (
                      <div className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/10 space-y-2">
                         <p className="text-[9px] font-black text-primary uppercase leading-none">Necessidades Especiais</p>
                         <p className="text-[10px] font-bold text-foreground">{(r.special_needs_type || []).join(", ") || "N/I"}</p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                       <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <UserCheck className="h-3.5 w-3.5" />
                       </div>
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-primary">Responsável Legal</h4>
                    </div>
                    <div className="space-y-2 text-xs font-medium">
                       <p className="font-bold text-foreground">{r.guardian_name}</p>
                       <p className="flex justify-between"><span className="text-muted-foreground">CPF:</span> <span>{r.guardian_cpf || "N/I"}</span></p>
                       <p className="flex justify-between"><span className="text-muted-foreground">Contato:</span> <span>{r.guardian_phone}</span></p>
                       <p className="text-muted-foreground text-[10px] mt-1 leading-tight">{r.guardian_address || "Endereço não informado"}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                       <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Link2 className="h-3.5 w-3.5" />
                       </div>
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-primary">Vínculo & Documentos</h4>
                    </div>
                    <div className="space-y-1.5">
                       {[
                         { label: "Certidão de Nasc.", exists: (r as any).birth_certificate_url },
                         { label: "Comprovante Resid.", exists: (r as any).proof_of_address_url },
                         { label: "Cartão de Vacina", exists: (r as any).vaccination_card_url },
                         { label: "Foto do Aluno", exists: (r as any).photo_url },
                       ].map((doc, idx) => (
                         <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-white/50 border border-primary/5">
                            <span className="text-[10px] font-bold text-muted-foreground uppercase">{doc.label}</span>
                            {doc.exists ? <CheckCircle className="h-3 w-3 text-emerald-500" /> : <XCircle className="h-3 w-3 text-rose-300" />}
                         </div>
                       ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                       <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                          <Clock className="h-3.5 w-3.5" />
                       </div>
                       <h4 className="text-[10px] font-black uppercase tracking-widest text-primary">Status Social</h4>
                    </div>
                    
                    {!cadData ? (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="w-full text-[10px] font-bold uppercase py-4 border-dashed border-primary/20 bg-primary/5 hover:bg-primary/10"
                        onClick={handleConsultCadUnico}
                        disabled={isConsulting}
                      >
                        {isConsulting ? <Loader2 className="h-3 w-3 mr-2 animate-spin" /> : <SearchCode className="h-3 w-3 mr-2" />}
                        Validar no CadÚnico
                      </Button>
                    ) : (
                      <div className="space-y-3 animate-in fade-in duration-500">
                        <div className="flex flex-col gap-1 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                          <p className="text-[9px] font-black text-emerald-600 uppercase">Renda Familiar</p>
                          <p className="text-xs font-bold text-emerald-900">{cadData.faixa_renda_per_capita?.descricao}</p>
                          {cadData.beneficiario_bolsa_familia && (
                            <Badge className="w-fit mt-1 bg-emerald-600 text-white border-none text-[8px] font-black px-1.5 py-0">Bolsa Família Ativo</Badge>
                          )}
                        </div>
                        <div className="text-[10px] space-y-1">
                          <p className="flex justify-between font-bold text-slate-500 uppercase tracking-tighter">
                            Situação: <span className="text-emerald-600">{cadData.cadastro_atualizado ? "Atualizado" : "Desatualizado"}</span>
                          </p>
                          <p className="text-slate-400 italic">Atualizado em: {new Date(cadData.data_atualizacao).toLocaleDateString()}</p>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-white shadow-sm border border-primary/5 mt-4">
                       <span className="text-3xl font-black text-primary leading-none">{r.position_in_queue || "—"}</span>
                       <span className="text-[9px] font-black text-muted-foreground uppercase mt-1">Lugar na fila</span>
                    </div>
                    {r.rejection_reason && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                         <p className="text-[9px] font-black text-rose-600 uppercase mb-1">Motivo do Indeferimento</p>
                         <p className="text-[10px] font-medium text-rose-800 italic leading-tight">{r.rejection_reason}</p>
                      </div>
                    )}
                  </div>
               </div>
            </td>
          </tr>
        </CollapsibleContent>
      </>
    </Collapsible>
  );
}

export default function PreEnrollmentAdminPage() {
  const { profile } = useAuth();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [schoolFilter, setSchoolFilter] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("all");
  const [rejectDialog, setRejectDialog] = useState(false);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const queryClient = useQueryClient();

  const { data: requests, isLoading } = useQuery({
    queryKey: ["pre-enrollments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pre_enrollments").select("*, schools:desired_school_id(name)").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  const { data: schools } = useQuery({
    queryKey: ["schools-vagas"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name").eq("is_active", true).order("name");
      return data || [];
    }
  });

  const { data: classes } = useQuery({
    queryKey: ["classes-vagas"],
    queryFn: async () => {
      const { data } = await supabase.from("classes").select("id, name, grade, shift, school_id, max_students").eq("is_active", true).order("name");
      return data || [];
    }
  });

  const { data: enrollments } = useQuery({
    queryKey: ["enrollments-vagas"],
    queryFn: async () => {
      const { data } = await supabase.from("enrollments").select("class_id, status").eq("status", "Matriculado");
      return data || [];
    }
  });

  const uniqueGrades = [...new Set(requests?.map((r) => r.desired_grade) || [])].sort();

  const filtered = requests?.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (schoolFilter !== "all" && r.desired_school_id !== schoolFilter) return false;
    if (gradeFilter !== "all" && r.desired_grade !== gradeFilter) return false;
    if (search && !r.student_name.toLowerCase().includes(search.toLowerCase()) && !r.protocol.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const total = requests?.length || 0;
  const aguardando = requests?.filter((r) => r.status === "Aguardando").length || 0;
  const chamados = requests?.filter((r) => r.status === "Chamado").length || 0;
  const matriculados = requests?.filter((r) => r.status === "Matriculado").length || 0;

  const updateStatus = async (id: string, status: string, reason?: string) => {
    const payload: any = { status, status_updated_at: new Date().toISOString() };
    if (reason) payload.rejection_reason = reason;
    if (status === "Chamado") payload.called_at = new Date().toISOString();
    if (status === "Matriculado") payload.enrolled_at = new Date().toISOString();
    const { error } = await supabase.from("pre_enrollments").update(payload).eq("id", id);
    if (error) toast.error("Erro: " + error.message);
    else {
      toast.success(`Status atualizado para ${status}`);
      logAudit({ action: "UPDATE", table_name: "pre_enrollments", record_id: id, module: "pre_matricula", new_values: { status, rejection_reason: reason } });
      queryClient.invalidateQueries({ queryKey: ["pre-enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["enrollments-vagas"] });
    }
  };

  const handleReject = () => {
    if (!rejectReason.trim()) { toast.error("Motivo é obrigatório"); return; }
    if (rejectId) updateStatus(rejectId, "Indeferido", rejectReason);
    setRejectDialog(false);
    setRejectReason("");
  };

  if (isLoading) return (
    <div className="space-y-6">
       <div className="flex justify-between items-center"><Skeleton className="h-10 w-48 rounded-xl" /><Skeleton className="h-10 w-32 rounded-xl" /></div>
       <div className="grid grid-cols-4 gap-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-3xl" />)}</div>
       <Skeleton className="h-96 w-full rounded-3xl" />
    </div>
  );

  return (
    <PageTransition>
      <div className="space-y-6 animate-in fade-in duration-500">
        {/* Lúcid Art Header Section */}
        <div className="glass-vibrant rounded-[3.5rem] p-10 text-slate-950 relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 mx-4 md:mx-0 transition-all duration-500 hover:shadow-2xl">
           <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-gradient-to-br from-[#00689D] to-indigo-600 flex items-center justify-center text-white shadow-[0_0_50px_rgba(0,104,157,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <ClipboardList className="h-10 w-10 animate-pulse" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-[#003B5C] text-white border-none rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md">
                    Central de Matrículas Digitais
                 </Badge>
                 <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                 <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em] backdrop-blur-md flex items-center gap-2 cursor-pointer shadow-sm">
                           <ShieldCheck className="h-3 w-3 animate-pulse" /> Protocolo EFGD Compliance
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="bg-white border-primary/10 text-[9px] font-black uppercase tracking-widest text-slate-950 shadow-xl">
                        Gestão auditada em conformidade com o Governo Digital
                      </TooltipContent>
                    </Tooltip>
                 </TooltipProvider>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-slate-950">
                 Gestão de <span className="text-primary italic">Vagas & Demandas</span>
              </h1>
              <p className="text-sm text-slate-500 font-medium max-w-2xl leading-relaxed italic">
                 Processamento de solicitações externas, controle de fila única municipal e auditoria de conformidade ODS 4/10.
              </p>
           </div>

           <div className="flex items-center gap-4 relative z-10">
              <Button onClick={() => {
                  const url = `${window.location.origin}/pre-matricula`;
                  navigator.clipboard.writeText(url);
                  toast.success("Link do Portal copiado!");
               }} className="h-14 bg-white border border-primary/10 text-primary hover:bg-primary hover:text-white px-8 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-sm transition-all active:scale-95 flex items-center gap-3">
                 <Link2 className="h-5 w-5" /> Copiar Link Público
              </Button>
              {isMasterRole(profile?.role) && (
                 <Button variant="outline" className="h-14 border-primary/10 hover:bg-white hover:text-primary px-8 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-sm transition-all flex items-center gap-3 bg-white/50">
                    <Paintbrush className="h-5 w-5" /> Editor Visual
                 </Button>
              )}
           </div>
           
           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-primary/[0.05] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* Lúcid Art KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Users, label: "Crianças na Fila", value: total, color: "text-indigo-600", bg: "bg-indigo-500/5", gradient: "from-indigo-500/20 to-transparent" },
            { icon: Clock, label: "Aguardando Vaga", value: aguardando, color: "text-amber-600", bg: "bg-amber-500/5", gradient: "from-amber-500/20 to-transparent" },
            { icon: UserCheck, label: "Prontos (Chamados)", value: chamados, color: "text-emerald-600", bg: "bg-emerald-500/5", gradient: "from-emerald-500/20 to-transparent" },
            { icon: GraduationCap, label: "Já na Escola", value: matriculados, color: "text-primary", bg: "bg-primary/5", gradient: "from-primary/20 to-transparent" },
          ].map((item) => (
            <Card key={item.label} className="border border-primary/5 shadow-soft hover:shadow-premium bg-white/70 backdrop-blur-xl rounded-[2.5rem] p-6 group transition-all duration-500 relative overflow-hidden">
              <div className={cn("absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-700", item.gradient)} />
              <div className="relative z-10 flex flex-col gap-4">
                <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 shadow-inner", item.bg, item.color)}>
                  <item.icon className="h-7 w-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none mb-1">{item.label}</p>
                  <p className="text-3xl font-black text-slate-950 tracking-tighter">{item.value}</p>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                   <motion.div initial={{ width: 0 }} animate={{ width: total > 0 ? `${(item.value / total) * 100}%` : '0%' }} transition={{ duration: 1.5, delay: 0.5 }} className={cn("h-full rounded-full", item.color.replace('text-', 'bg-'))} />
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Tabs defaultValue="solicitacoes" className="w-full">
          <div className="overflow-x-auto pb-2 scrollbar-hide">
            <TabsList className="h-11 p-1 bg-white/40 backdrop-blur-md border border-primary/10 rounded-xl inline-flex min-w-full sm:min-w-0">
              <TabsTrigger value="solicitacoes" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-4 text-xs font-bold transition-all gap-2">
                <ClipboardList className="h-3.5 w-3.5" /> Fila de Espera
              </TabsTrigger>
              <TabsTrigger value="vagas" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-4 text-xs font-bold transition-all gap-2">
                <LayoutDashboard className="h-3.5 w-3.5" /> Vagas nas Escolas
              </TabsTrigger>
              {isMasterRole(profile?.role) && (
                <TabsTrigger value="editor" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-primary data-[state=active]:shadow-sm px-4 text-xs font-bold transition-all gap-2">
                  <Paintbrush className="h-3.5 w-3.5" /> Design do Portal
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          <div className="mt-6">
            <TabsContent value="solicitacoes" className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
               {/* Filters */}
               <div className="flex flex-col lg:flex-row gap-3 items-center bg-white/40 backdrop-blur-md p-3 rounded-2xl border border-primary/5 shadow-sm">
                  <div className="relative flex-1 w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Pesquisar por nome do aluno ou protocolo..." 
                      value={search} 
                      onChange={(e) => setSearch(e.target.value)} 
                      className="h-11 pl-10 bg-white/60 border-primary/5 focus:ring-primary/10 rounded-xl text-xs font-medium" 
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="h-11 w-full sm:w-[150px] bg-white/60 border-primary/5 rounded-xl text-[10px] font-black uppercase tracking-tighter"><SelectValue placeholder="Status" /></SelectTrigger>
                      <SelectContent className="rounded-xl border-primary/10">
                        <SelectItem value="all">Todos Status</SelectItem>
                        <SelectItem value="Aguardando">Aguardando</SelectItem>
                        <SelectItem value="Chamado">Chamado</SelectItem>
                        <SelectItem value="Matriculado">Matriculado</SelectItem>
                        <SelectItem value="Indeferido">Indeferido</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                      <SelectTrigger className="h-11 w-full sm:w-[180px] bg-white/60 border-primary/5 rounded-xl text-[10px] font-black uppercase tracking-tighter"><SelectValue placeholder="Escola" /></SelectTrigger>
                      <SelectContent className="rounded-xl border-primary/10">
                        <SelectItem value="all">Todas Unidades</SelectItem>
                        {schools?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={gradeFilter} onValueChange={setGradeFilter}>
                      <SelectTrigger className="h-11 w-full sm:w-[130px] bg-white/60 border-primary/5 rounded-xl text-[10px] font-black uppercase tracking-tighter"><SelectValue placeholder="Série" /></SelectTrigger>
                      <SelectContent className="rounded-xl border-primary/10">
                        <SelectItem value="all">Todas Séries</SelectItem>
                        {uniqueGrades.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
               </div>

              <Card className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-3xl overflow-hidden">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/30">
                        <tr>
                          <th className="text-left p-4 font-bold text-muted-foreground h-12">Protocolo</th>
                          <th className="text-left p-4 font-bold text-muted-foreground h-12">Aluno / Status</th>
                          <th className="text-left p-4 font-bold text-muted-foreground h-12">Série</th>
                          <th className="text-left p-4 font-bold text-muted-foreground h-12 hidden md:table-cell">Turno</th>
                          <th className="text-left p-4 font-bold text-muted-foreground h-12 hidden md:table-cell">Escola Desejada</th>
                          <th className="text-left p-4 font-bold text-muted-foreground h-12">Status</th>
                          <th className="text-right p-4 font-bold text-muted-foreground h-12">1. Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered?.map((r) => (
                          <RequestDetailRow
                            key={r.id}
                            r={r}
                            onApprove={() => updateStatus(r.id, r.status === "Chamado" ? "Matriculado" : "Chamado")}
                            onReject={() => {setRejectId(r.id);setRejectDialog(true);}} 
                          />
                        ))}
                        {filtered?.length === 0 && (
                          <tr><td colSpan={7} className="p-20 text-center text-muted-foreground font-medium italic">Nenhuma solicitação encontrada pelos filtros aplicados</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="vagas" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
               <div className="bg-primary/5 border border-primary/10 p-6 rounded-3xl mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center shadow-lg">
                        <ShieldCheck className="h-6 w-6" />
                     </div>
                     <div>
                        <h3 className="text-lg font-black text-foreground tracking-tight">Ocupação das Escolas</h3>
                        <p className="text-xs text-muted-foreground font-medium">Acompanhe quantas vagas restam em cada escola e turma em tempo real.</p>
                     </div>
                  </div>
                  <Button variant="ghost" className="text-xs font-black uppercase text-primary gap-2 hover:bg-white transition-all rounded-xl">
                     Baixar Tabela <FileBarChart className="h-4 w-4" />
                  </Button>
               </div>
               <VacancyPanel schools={schools || []} classes={classes || []} enrollments={enrollments || []} />
            </TabsContent>

            {isMasterRole(profile?.role) && (
              <TabsContent value="editor" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <LandingPageEditor />
              </TabsContent>
            )}
          </div>
        </Tabs>

        {/* Dialogs with Lucid Art Styling */}
        <Dialog open={rejectDialog} onOpenChange={setRejectDialog}>
          <DialogContent className="p-0 overflow-hidden border-none bg-white rounded-3xl shadow-premium max-w-sm">
            <div className="p-6 bg-rose-500/10 border-b border-rose-500/10">
               <DialogTitle className="text-lg font-black text-rose-600 flex items-center gap-2 tracking-tight">
                  <XCircle className="h-5 w-5" /> Negar Pedido de Vaga
               </DialogTitle>
            </div>
            <div className="p-6 space-y-4">
               <div>
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2 block">Por que a vaga não pode ser dada?</Label>
                  <Textarea 
                    value={rejectReason} 
                    onChange={(e) => setRejectReason(e.target.value)} 
                    placeholder="Escreva de forma simples o motivo. Ex: Sem vagas para a turma solicitada..." 
                    className="min-h-[120px] rounded-xl border-primary/10 focus:ring-rose-500/20 text-xs font-medium"
                  />
                  <p className="text-[9px] text-muted-foreground font-medium mt-2 leading-tight">Os pais receberão esta mensagem por e-mail e no portal.</p>
               </div>
            </div>
            <div className="p-6 border-t bg-muted/5 flex gap-2">
              <Button variant="ghost" className="flex-1 rounded-xl h-11 font-bold text-xs" onClick={() => setRejectDialog(false)}>Cancelar</Button>
              <Button variant="destructive" className="flex-1 rounded-xl h-11 font-bold text-xs shadow-sm bg-rose-600 hover:bg-rose-700" onClick={handleReject}>Negar Vaga</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
}