import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { format, differenceInDays } from "date-fns";
import { AlertTriangle, CheckCircle, Plus, Search, FileText, Loader2, ChevronDown, Phone, MapPin, Clock, ShieldCheck, User, Users, Building2, Calendar, Target, Zap, Activity, Info, Megaphone, Fingerprint, History, Sparkles } from "lucide-react";

const ACTION_TYPES = ["Ligação Telefônica", "Visita Domiciliar", "Notificação ao Conselho Tutelar", "Reunião com Responsáveis", "Encaminhamento CRAS", "Outro"];
const ACTION_ICONS: Record<string, any> = {
  "Ligação Telefônica": Phone, 
  "Visita Domiciliar": MapPin, 
  "Notificação ao Conselho Tutelar": FileText,
  "Reunião com Responsáveis": Users, 
  "Encaminhamento CRAS": Building2, 
  "Outro": Info,
};

function getUrgencyLevel(consecutiveAbsences: number, daysOpen: number) {
  if (consecutiveAbsences >= 10 || daysOpen >= 30) return { label: "Crítico", color: "destructive" as const, priority: 3, bg: "bg-rose-500/10 text-rose-600 border-rose-500/20" };
  if (consecutiveAbsences >= 7 || daysOpen >= 15) return { label: "Alto", color: "destructive" as const, priority: 2, bg: "bg-orange-500/10 text-orange-600 border-orange-500/20" };
  if (consecutiveAbsences >= 5 || daysOpen >= 7) return { label: "Médio", color: "default" as const, priority: 1, bg: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20" };
  return { label: "Baixo", color: "secondary" as const, priority: 0, bg: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" };
}

interface Props {
  sortedCases: any[];
  actions: any[];
  schools: any[];
  isSecretaria: boolean;
  canManage: boolean;
  filterStatus: string;
  setFilterStatus: (v: string) => void;
  filterUrgency: string;
  setFilterUrgency: (v: string) => void;
  filterSchool: string;
  setFilterSchool: (v: string) => void;
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  onAddAction: (caseId: string, actionType: string, description: string) => void;
  onCloseCase: (caseId: string, resolution: string) => void;
  onConselhoTutelarPDF: (caseData: any) => void;
  onCadunicoCheck: (caseId: string, cpf: string | null) => void;
  cadunicoResults: Record<string, any>;
  cadunicoLoading: boolean;
  addActionPending: boolean;
}

export default function ActiveSearchCasesTab({
  sortedCases, actions, schools, isSecretaria, canManage,
  filterStatus, setFilterStatus, filterUrgency, setFilterUrgency,
  filterSchool, setFilterSchool, searchTerm, setSearchTerm,
  onAddAction, onCloseCase, onConselhoTutelarPDF,
  onCadunicoCheck, cadunicoResults, cadunicoLoading, addActionPending,
}: Props) {
  const [expandedCase, setExpandedCase] = useState<string | null>(null);
  const [actionDialog, setActionDialog] = useState<string | null>(null);
  const [actionForm, setActionForm] = useState({ action_type: ACTION_TYPES[0], description: "" });
  const [closeDialog, setCloseDialog] = useState<string | null>(null);
  const [resolution, setResolution] = useState("");

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
      {/* Filter Workstation Lucid Art */}
      <div className="flex flex-wrap items-center gap-4 bg-white/40 backdrop-blur-xl p-6 rounded-[2.5rem] border border-primary/5 shadow-premium">
        <div className="flex-1 min-w-[280px] max-w-md relative group">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-600/40 group-focus-within:text-indigo-600 transition-all" />
          <Input 
            placeholder="Pesquisar no dossier..." 
            value={searchTerm} 
            onChange={e => setSearchTerm(e.target.value)} 
            className="h-12 pl-12 bg-white/60 border-primary/5 focus:ring-indigo-600/5 rounded-2xl font-bold text-xs shadow-inner" 
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[180px] h-12 bg-white/60 border-primary/5 rounded-2xl px-5 text-[10px] font-black uppercase tracking-widest">
              <SelectValue placeholder="1. Situação do Caso" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 bg-white/90 backdrop-blur-xl">
              <SelectItem value="all">Todos Status</SelectItem>
              <SelectItem value="Aberto">Aberto</SelectItem>
              <SelectItem value="Em andamento">Em andamento</SelectItem>
              <SelectItem value="Resolvido">Resolvido</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={filterUrgency} onValueChange={setFilterUrgency}>
            <SelectTrigger className="w-[160px] h-12 bg-white/60 border-primary/5 rounded-2xl px-5 text-[10px] font-black uppercase tracking-widest">
              <SelectValue placeholder="2. Nível de Risco" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 bg-white/90 backdrop-blur-xl">
              <SelectItem value="all">Qualquer Risco</SelectItem>
              <SelectItem value="Crítico">Crítico</SelectItem>
              <SelectItem value="Alto">Alto</SelectItem>
              <SelectItem value="Médio">Médio</SelectItem>
              <SelectItem value="Baixo">Baixo</SelectItem>
            </SelectContent>
          </Select>
          
          {isSecretaria && (
            <Select value={filterSchool} onValueChange={setFilterSchool}>
              <SelectTrigger className="w-[220px] h-12 bg-white/60 border-primary/5 rounded-2xl px-5 text-[10px] font-black uppercase tracking-widest">
                <SelectValue placeholder="3. Unidade Escolar" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-primary/5 bg-white/90 backdrop-blur-xl max-h-[300px]">
                <SelectItem value="all">Todas as Escolas</SelectItem>
                {schools.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
        
        <div className="ml-auto hidden xl:block">
           <Badge variant="outline" className="h-10 bg-indigo-600/5 text-indigo-600 border-none rounded-2xl px-4 text-[10px] font-black uppercase tracking-widest">
              {sortedCases.length} Casos Filtrados
           </Badge>
        </div>
      </div>

      {/* Cases Dossier List Lucid Art */}
      <div className="space-y-6">
        {sortedCases.length === 0 ? (
          <div className="bg-white/40 backdrop-blur-md rounded-[3rem] p-24 text-center space-y-6 border border-primary/5 shadow-premium">
             <div className="w-24 h-24 bg-white rounded-[2rem] flex items-center justify-center text-indigo-900/10 mx-auto shadow-2xl">
                <Target className="h-12 w-12" />
             </div>
             <div>
                <h3 className="text-xl font-black text-indigo-950 uppercase tracking-tighter">Nenhum aluno em risco localizado</h3>
                <p className="text-sm text-indigo-900/30 font-bold italic mt-1">Não encontramos alunos que precisem de intervenção com estes filtros.</p>
             </div>
          </div>
        ) : (
          <div className="grid gap-6">
            {sortedCases.map((c: any) => {
              const caseActions = actions.filter((a: any) => a.case_id === c.id);
              const daysOpen = differenceInDays(new Date(), new Date(c.opened_at));
              const urgency = getUrgencyLevel(c.consecutive_absences, daysOpen);
              const isExpanded = expandedCase === c.id;

              return (
                <Card key={c.id} className={cn(
                  "border-none shadow-premium rounded-[2.5rem] bg-white/60 backdrop-blur-xl overflow-hidden transition-all duration-500 group hover:bg-white/80",
                  isExpanded && "shadow-2xl ring-2 ring-indigo-600/5"
                )}>
                  <div className="p-8">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-8">
                      {/* Identity Card */}
                      <div className="flex items-center gap-6 flex-1">
                        <div className="w-20 h-20 rounded-[2rem] bg-white flex items-center justify-center text-indigo-600 shadow-2xl shrink-0 group-hover:rotate-6 transition-transform relative">
                           <User className="h-10 w-10" />
                           {c.status === "Aberto" && urgency.priority >= 2 && (
                             <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-rose-500 flex items-center justify-center text-white text-[10px] font-black border-4 border-white animate-bounce-subtle">!</div>
                           )}
                        </div>
                        <div className="space-y-1">
                           <div className="flex items-center gap-3 flex-wrap">
                              <h3 className="text-2xl font-black text-indigo-950 tracking-tighter uppercase leading-none">{c.students?.full_name}</h3>
                              <Badge className={cn("rounded-full px-4 h-6 text-[9px] font-black uppercase tracking-widest border border-transparent shadow-sm", urgency.bg)}>
                                 {urgency.label}
                              </Badge>
                              <Badge variant={c.status === "Resolvido" ? "outline" : "default"} className={cn("rounded-full px-4 h-6 text-[9px] font-black uppercase tracking-widest border-none shadow-sm", 
                                c.status === "Aberto" ? "bg-rose-500 text-white" : 
                                c.status === "Em andamento" ? "bg-indigo-600 text-white" : "bg-emerald-500 text-white")}>
                                 {c.status}
                              </Badge>
                           </div>
                           <div className="flex items-center gap-4 text-[10px] text-indigo-900/40 font-black uppercase tracking-widest">
                              <span className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> {(c.students as any)?.schools?.name?.replace("E.M.E.F. ", "")}</span>
                              <span className="flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5 text-rose-500" /> {c.consecutive_absences} Faltas</span>
                              <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {daysOpen} Dias Operante</span>
                           </div>
                        </div>
                      </div>

                      {/* Action Station */}
                      <div className="flex items-center gap-3">
                         {canManage && c.status !== "Resolvido" && (
                           <div className="flex items-center gap-3">
                              <Dialog open={actionDialog === c.id} onOpenChange={open => setActionDialog(open ? c.id : null)}>
                                <DialogTrigger asChild>
                                  <Button className="h-14 px-8 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-100 transition-all active:scale-95">
                                    <Plus className="h-4 w-4 mr-2" /> Registrar Ação
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-xl p-0 overflow-hidden border-none bg-white rounded-[3rem] shadow-premium">
                                   <div className="p-8 bg-indigo-600 flex items-center gap-6">
                                      <div className="w-16 h-16 rounded-[1.5rem] bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                                         <Zap className="h-8 w-8" />
                                      </div>
                                      <div className="space-y-1">
                                         <DialogTitle className="text-2xl font-black tracking-tighter text-white uppercase leading-none">Intervenção Direta</DialogTitle>
                                         <p className="text-[10px] text-indigo-100 font-black uppercase tracking-widest opacity-80">Registro de Atividade de Busca Ativa</p>
                                      </div>
                                   </div>
                                   <div className="p-10 space-y-6">
                                      <div className="space-y-3">
                                         <label className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest ml-1">Natureza da Intervenção</label>
                                         <Select value={actionForm.action_type} onValueChange={v => setActionForm(p => ({ ...p, action_type: v }))}>
                                            <SelectTrigger className="h-14 bg-slate-50 border-none rounded-2xl px-6 text-xs font-black uppercase tracking-widest">
                                               <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-2xl border-none shadow-premium">
                                               {ACTION_TYPES.map(t => <SelectItem key={t} value={t} className="text-xs font-bold uppercase py-3">{t}</SelectItem>)}
                                            </SelectContent>
                                         </Select>
                                      </div>
                                      <div className="space-y-3">
                                         <label className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest ml-1">Relatórios & Observações</label>
                                         <Textarea 
                                            placeholder="Descreva minuciosamente os desdobramentos desta ação..." 
                                            value={actionForm.description} 
                                            onChange={e => setActionForm(p => ({ ...p, description: e.target.value }))} 
                                            className="min-h-[150px] bg-slate-50 border-none rounded-2xl p-6 text-xs font-bold shadow-inner focus:bg-white transition-all"
                                         />
                                      </div>
                                   </div>
                                   <div className="p-10 bg-slate-50/50 flex gap-4">
                                      <Button onClick={() => setActionDialog(null)} variant="ghost" className="flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-widest text-indigo-900/40">Cancelar</Button>
                                      <Button 
                                         onClick={() => {
                                            onAddAction(c.id, actionForm.action_type, actionForm.description);
                                            setActionDialog(null);
                                            setActionForm({ action_type: ACTION_TYPES[0], description: "" });
                                         }} 
                                         disabled={addActionPending} 
                                         className="flex-[2] h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100"
                                      >
                                         {addActionPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ShieldCheck className="h-4 w-4 mr-2" />} Confirmar Atividade
                                      </Button>
                                   </div>
                                </DialogContent>
                              </Dialog>

                              <Dialog open={closeDialog === c.id} onOpenChange={open => setCloseDialog(open ? c.id : null)}>
                                <DialogTrigger asChild>
                                  <Button variant="ghost" className="h-14 px-8 rounded-2xl bg-emerald-500/10 text-emerald-600 hover:bg-emerald-600 hover:text-white text-[10px] font-black uppercase tracking-[0.2em] transition-all">
                                    <CheckCircle className="h-4 w-4 mr-2" /> Encerrar
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-xl p-0 overflow-hidden border-none bg-white rounded-[3rem] shadow-premium">
                                   <div className="p-8 bg-emerald-600 flex items-center gap-6">
                                      <div className="w-16 h-16 rounded-[1.5rem] bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
                                         <CheckCircle className="h-8 w-8" />
                                      </div>
                                      <div className="space-y-1">
                                         <DialogTitle className="text-2xl font-black tracking-tighter text-white uppercase leading-none">Desfecho Protocolar</DialogTitle>
                                         <p className="text-[10px] text-emerald-100 font-black uppercase tracking-widest opacity-80">Justificativa de Resolução de Caso</p>
                                      </div>
                                   </div>
                                   <div className="p-10 space-y-6">
                                      <div className="space-y-3">
                                         <label className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest ml-1">Memória de Resolução</label>
                                         <Textarea 
                                            placeholder="Relate os resultados finais e a condição do estudante..." 
                                            value={resolution} 
                                            onChange={e => setResolution(e.target.value)} 
                                            className="min-h-[150px] bg-slate-50 border-none rounded-2xl p-6 text-xs font-bold shadow-inner focus:bg-white transition-all"
                                         />
                                      </div>
                                   </div>
                                   <div className="p-10 bg-slate-50/50 flex gap-4">
                                      <Button onClick={() => setCloseDialog(null)} variant="ghost" className="flex-1 h-14 rounded-2xl text-[10px] font-black uppercase tracking-widest text-indigo-900/40">Cancelar</Button>
                                      <Button 
                                         onClick={() => {
                                            onCloseCase(c.id, resolution);
                                            setCloseDialog(null);
                                            setResolution("");
                                         }} 
                                         className="flex-[2] h-14 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-emerald-100"
                                      >
                                         CONFIRMAR ENCERRAMENTO
                                      </Button>
                                   </div>
                                </DialogContent>
                              </Dialog>
                           </div>
                         )}

                         <Button 
                           variant="ghost" 
                           onClick={() => setExpandedCase(isExpanded ? null : c.id)}
                           className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-all", isExpanded ? "bg-indigo-600 text-white rotate-180" : "bg-indigo-600/5 text-indigo-600")}
                         >
                            <ChevronDown className="h-6 w-6" />
                         </Button>
                      </div>
                    </div>

                    {/* Collapsible Dossier Details */}
                    <Collapsible open={isExpanded}>
                      <CollapsibleContent className="animate-in slide-in-from-top-4 duration-500 overflow-hidden">
                        <div className="mt-10 pt-10 border-t border-indigo-600/5 space-y-10">
                          {/* Metadata Station */}
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                             {[
                               { label: "Responsável Legal", value: c.students?.guardian_name || "Não Declarado", icon: Users },
                               { label: "Contato Protegido", value: c.students?.guardian_phone || "Sem Reg. Telefônico", icon: Phone },
                               { label: "Data de Protocolo", value: format(new Date(c.opened_at), "dd 'de' MMMM 'de' yyyy"), icon: Calendar },
                               { label: "Desfecho Atual", value: c.resolution || "Protocolo em Tramitação", icon: Activity },
                             ].map((item, idx) => (
                               <div key={idx} className="space-y-3 group/meta">
                                  <div className="flex items-center gap-2">
                                     <item.icon className="h-4 w-4 text-indigo-600/40 group-hover/meta:text-indigo-600 transition-colors" />
                                     <span className="text-[10px] font-black text-indigo-900/30 uppercase tracking-[0.2em]">{item.label}</span>
                                  </div>
                                  <p className="text-sm font-black text-indigo-950 uppercase tracking-tighter truncate">{item.value}</p>
                               </div>
                             ))}
                          </div>

                          {/* Social Intelligence Integration */}
                          <div className="bg-indigo-600 shadow-premium p-8 rounded-[2.5rem] relative overflow-hidden group/social">
                             <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                                <div className="space-y-3">
                                   <div className="flex items-center gap-3">
                                      <Badge className="bg-white/20 text-white border-none rounded-full px-4 h-6 text-[9px] font-black uppercase tracking-widest backdrop-blur-md">Integração</Badge>
                                      <h4 className="text-xl font-black text-white tracking-tighter uppercase whitespace-nowrap">Verificar Benefícios do CadÚnico</h4>
                                   </div>
                                   <p className="text-xs text-indigo-100 font-medium italic opacity-70">Sincronização dimensional com a rede de proteção social do Governo Federal.</p>
                                </div>
                                <Button 
                                  onClick={() => onCadunicoCheck(c.id, c.students?.cpf)} 
                                  disabled={cadunicoLoading} 
                                  className="h-14 px-10 bg-white hover:bg-indigo-50 text-indigo-600 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] shadow-2xl transition-all active:scale-95"
                                >
                                  {cadunicoLoading ? <Loader2 className="h-4 w-4 animate-spin mr-3" /> : <ShieldCheck className="h-4 w-4 mr-3" />} Executar Varredura
                                </Button>
                             </div>

                             {cadunicoResults[c.id] && (
                               <div className="relative z-10 mt-8 grid grid-cols-2 md:grid-cols-4 gap-6 animate-in slide-in-from-top-4 duration-700">
                                  {[
                                    { label: "Bolsa Família", value: cadunicoResults[c.id].bolsa_familia ? "Beneficiário Ativo" : "Sem Registro Ativo", icon: Target },
                                    { label: "BPC / Auxílio", value: cadunicoResults[c.id].bpc ? "Contemplado" : "Sem Requisito", icon: Activity },
                                    { label: "Renda Percapita", value: cadunicoResults[c.id].renda_per_capita ? `R$ ${cadunicoResults[c.id].renda_per_capita}` : "Não Informado", icon: Fingerprint },
                                    { label: "Número do NIS", value: cadunicoResults[c.id].nis || c.students?.nis_number || "Aguardando Consulta", icon: Info },
                                  ].map((info, idx) => (
                                    <div key={idx} className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/5 space-y-1">
                                       <span className="text-[9px] font-black text-indigo-100/50 uppercase tracking-widest block">{info.label}</span>
                                       <p className="text-xs font-black text-white uppercase tracking-tighter truncate">{info.value}</p>
                                    </div>
                                  ))}
                               </div>
                             )}
                             <Sparkles className="absolute -right-12 -bottom-12 h-48 w-48 text-white opacity-5 pointer-events-none group-hover/social:rotate-45 transition-transform duration-1000" />
                          </div>

                          {/* Historical Timeline */}
                          <div className="space-y-6">
                             <div className="flex items-center gap-3">
                                <History className="h-5 w-5 text-indigo-600/40" />
                                <h4 className="text-sm font-black text-indigo-950 uppercase tracking-[0.2em]">Linha do Tempo de Intervenções</h4>
                             </div>

                             {caseActions.length === 0 ? (
                               <div className="bg-slate-50 rounded-[2rem] p-12 text-center border-2 border-dashed border-slate-200">
                                  <p className="text-xs font-black text-muted-foreground/30 uppercase tracking-widest italic">Nenhuma ação oficial documentada até o momento.</p>
                               </div>
                             ) : (
                               <div className="space-y-4 relative pl-6">
                                  <div className="absolute left-[7px] top-4 bottom-4 w-1 bg-indigo-600/10 rounded-full" />
                                  {caseActions.map((a: any, i: number) => {
                                    const ActionIcon = ACTION_ICONS[a.action_type] || Info;
                                    return (
                                      <div key={a.id} className="relative group/action">
                                         <div className={cn(
                                           "absolute -left-[23px] top-1.5 w-4 h-4 rounded-full border-4 border-white transition-all shadow-sm z-10",
                                           i === 0 ? "bg-indigo-600 scale-125" : "bg-slate-300"
                                         )} />
                                         <div className="bg-white rounded-3xl p-6 shadow-sm border border-primary/5 hover:shadow-premium transition-all">
                                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                               <div className="flex items-center gap-4">
                                                  <div className="w-12 h-12 rounded-2xl bg-indigo-600/5 flex items-center justify-center text-indigo-600 group-hover/action:bg-indigo-600 group-hover/action:text-white transition-all">
                                                     <ActionIcon className="h-5 w-5" />
                                                  </div>
                                                  <div>
                                                     <h5 className="text-sm font-black text-indigo-950 uppercase tracking-tighter leading-none">{a.action_type}</h5>
                                                     <span className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest block mt-1">{format(new Date(a.action_date), "dd/MM/yyyy 'às' HH:mm")}</span>
                                                  </div>
                                               </div>
                                               <Badge variant="secondary" className="bg-slate-100 text-[9px] font-black uppercase tracking-widest px-4 h-6 border-none">Oficializado</Badge>
                                            </div>
                                            {a.description && (
                                              <div className="mt-4 pt-4 border-t border-slate-50 italic text-sm text-indigo-950/60 font-medium leading-relaxed">
                                                 "{a.description}"
                                              </div>
                                            )}
                                         </div>
                                      </div>
                                    );
                                  })}
                               </div>
                             )}
                          </div>

                          {/* Compliance Reporting */}
                          {c.status === "Aberto" && urgency.priority >= 2 && (
                            <div className="flex items-center justify-between gap-6 p-8 rounded-[2rem] bg-rose-50 border border-rose-200">
                               <div className="flex items-center gap-6">
                                  <div className="w-16 h-16 rounded-2xl bg-rose-500 flex items-center justify-center text-white shadow-xl shadow-rose-200 shrink-0">
                                     <Megaphone className="h-8 w-8 animate-pulse" />
                                  </div>
                                  <div className="space-y-1">
                                     <h5 className="text-lg font-black text-rose-950 uppercase tracking-tighter leading-none">Obrigatoriedade de Notificação</h5>
                                     <p className="text-xs text-rose-700 font-bold opacity-80 italic">Art. 56, ECA: Esgotados os recursos escolares, o Conselho deve ser acionado sob pena de prevaricação.</p>
                                  </div>
                               </div>
                               <Button 
                                 onClick={() => onConselhoTutelarPDF(c)}
                                 className="h-14 px-8 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-rose-200 transition-all active:scale-95 whitespace-nowrap"
                               >
                                  <FileText className="h-4 w-4 mr-3" /> Gerar Dossiê (PDF)
                               </Button>
                            </div>
                          )}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
