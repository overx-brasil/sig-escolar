import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Megaphone, Search, Users, Clock, AlertTriangle, Info, CheckCircle, Eye, EyeOff, Zap, ShieldCheck, Target, Activity } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  secretaria_educacao: "Secretaria de Educação", diretor: "Diretor", secretario_escolar: "Secretário Escolar",
  professor: "Professor", pai_responsavel: "Pai/Responsável", monitor: "Monitor", contador: "Contador", bibliotecario: "Bibliotecário",
};

const PRIORITY_CONFIG: Record<string, { label: string; bg: string; text: string; icon: any }> = {
  normal: { label: "Normal", bg: "bg-indigo-500/10", text: "text-indigo-600", icon: Info },
  importante: { label: "Importante", bg: "bg-amber-500/10", text: "text-amber-600", icon: AlertTriangle },
  urgente: { label: "Urgente", bg: "bg-rose-500/10", text: "text-rose-600", icon: Zap },
};

interface Communication {
  id: string; author_id: string; school_id: string | null; title: string; message: string;
  priority: string; target_roles: string[]; is_published: boolean; created_at: string;
  requires_read_confirmation?: boolean; hide_content_until_confirmed?: boolean; content_preview?: string;
}

interface Props {
  filteredComms: Communication[];
  stats: { total: number; urgente: number; importante: number; normal: number };
  search: string; setSearch: (v: string) => void;
  filterSchool: string; setFilterSchool: (v: string) => void;
  filterPriority: string; setFilterPriority: (v: string) => void;
  filterDateRange: string; setFilterDateRange: (v: string) => void;
  filterReadStatus: string; setFilterReadStatus: (v: string) => void;
  schools: { id: string; name: string }[];
  myReadMap: Map<string, any>;
  allReads: any[];
  profileId: string;
  canManage: boolean;
  getAuthorName: (id: string) => string;
  getSchoolName: (id: string | null) => string;
  getTargetUserCount: (comm: Communication) => number;
  onConfirmRead: (commId: string) => void;
  onOpenReadDetails: (commId: string) => void;
}

export default function CommunicationListTab({
  filteredComms, search, setSearch, filterSchool, setFilterSchool,
  filterPriority, setFilterPriority, filterDateRange, setFilterDateRange,
  filterReadStatus, setFilterReadStatus, schools, myReadMap, allReads,
  profileId, canManage, getAuthorName, getSchoolName, getTargetUserCount,
  onConfirmRead, onOpenReadDetails,
}: Props) {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
      {/* Filter Station Lucid Art */}
      <div className="flex flex-wrap items-center gap-4 bg-white/40 backdrop-blur-xl p-6 rounded-[2.5rem] border border-primary/5 shadow-premium">
        <div className="flex-1 min-w-[280px] max-w-md relative group">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-indigo-600/40 group-focus-within:text-indigo-600 transition-all font-black" />
          <Input 
            placeholder="Pesquisar em editais e comunicados..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            className="h-12 pl-12 bg-white/60 border-primary/5 focus:ring-indigo-600/5 rounded-2xl font-bold text-xs shadow-inner" 
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <Select value={filterSchool} onValueChange={setFilterSchool}>
            <SelectTrigger className="w-[180px] h-12 bg-white/60 border-primary/5 rounded-2xl px-5 text-[10px] font-black uppercase tracking-widest">
              <SelectValue placeholder="1. Origem" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 bg-white/90 backdrop-blur-xl">
              <SelectItem value="all">Todas Origens</SelectItem>
              <SelectItem value="global">Comunicados Federais</SelectItem>
              {schools.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterPriority} onValueChange={setFilterPriority}>
            <SelectTrigger className="w-[140px] h-12 bg-white/60 border-primary/5 rounded-2xl px-5 text-[10px] font-black uppercase tracking-widest">
              <SelectValue placeholder="2. Prioridade" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 bg-white/90 backdrop-blur-xl">
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="importante">Importante</SelectItem>
              <SelectItem value="urgente">Urgente</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterReadStatus} onValueChange={setFilterReadStatus}>
            <SelectTrigger className="w-[140px] h-12 bg-white/60 border-primary/5 rounded-2xl px-5 text-[10px] font-black uppercase tracking-widest">
              <SelectValue placeholder="3. Leitura" />
            </SelectTrigger>
            <SelectContent className="rounded-2xl border-primary/5 bg-white/90 backdrop-blur-xl">
               <SelectItem value="all">Todos Estados</SelectItem>
               <SelectItem value="lido">Lidos</SelectItem>
               <SelectItem value="nao_lido">Não lidos</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="ml-auto hidden xl:block">
           <Badge variant="outline" className="h-10 bg-indigo-600/5 text-indigo-600 border-none rounded-2xl px-4 text-[10px] font-black uppercase tracking-widest">
              {filteredComms.length} Publicações Ativas
           </Badge>
        </div>
      </div>

      {/* Communications Mural Lucid Art */}
      <div className="space-y-6">
        {filteredComms.length === 0 ? (
          <div className="bg-white/40 backdrop-blur-md rounded-[3rem] p-24 text-center space-y-6 border border-primary/5 shadow-premium">
             <div className="w-24 h-24 bg-white rounded-[2rem] flex items-center justify-center text-indigo-900/10 mx-auto shadow-2xl">
                <Megaphone className="h-12 w-12" />
             </div>
             <div>
                <h3 className="text-xl font-black text-indigo-950 uppercase tracking-tighter">Mural Vazio</h3>
                <p className="text-sm text-indigo-900/30 font-bold italic mt-1">Nenhum aviso ou comunicado encontrado.</p>
             </div>
          </div>
        ) : (
          <div className="grid gap-6">
            {filteredComms.map(comm => {
              const pc = PRIORITY_CONFIG[comm.priority] || PRIORITY_CONFIG.normal;
              const PIcon = pc.icon;
              const myRead = myReadMap.get(comm.id);
              const isHidden = comm.hide_content_until_confirmed && !myRead?.read_confirmed && comm.author_id !== profileId;
              const commReads = allReads.filter(r => r.communication_id === comm.id);
              const confirmedCount = commReads.filter(r => r.read_confirmed).length;
              const targetCount = getTargetUserCount(comm);
              const isAuthor = comm.author_id === profileId;

              return (
                <Card key={comm.id} className="border-none shadow-premium rounded-[2.5rem] bg-white/60 backdrop-blur-xl overflow-hidden transition-all duration-500 group hover:bg-white/80">
                  <div className="p-10 flex flex-col md:flex-row gap-10">
                     {/* Status Badge Sidebar */}
                     <div className="flex md:flex-col items-center gap-4 shrink-0">
                        <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform", pc.bg, pc.text)}>
                           <PIcon className="h-8 w-8" />
                        </div>
                        <div className="w-[1px] h-12 bg-indigo-600/5 hidden md:block" />
                        <div className="flex md:flex-col gap-2">
                           {comm.requires_read_confirmation && (
                             <Badge className="bg-indigo-600/5 text-indigo-600 border-none rounded-full px-3 h-6 text-[9px] font-black uppercase tracking-widest" title="Exige Confirmação">
                               <ShieldCheck className="h-3 w-3 mr-1" /> REQ
                             </Badge>
                           )}
                           {myRead?.read_confirmed && (
                             <Badge className="bg-emerald-500 text-white border-none rounded-full px-3 h-6 text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-100">
                               <CheckCircle className="h-3 w-3 mr-1" /> LIDO
                             </Badge>
                           )}
                        </div>
                     </div>

                     {/* Content Station */}
                     <div className="flex-1 space-y-6">
                        <div className="space-y-2">
                           <div className="flex flex-wrap items-center gap-3">
                              <Badge className={cn("rounded-full px-4 h-6 text-[9px] font-black uppercase tracking-widest border-none shadow-sm", pc.bg, pc.text)}>
                                 {pc.label}
                              </Badge>
                              <span className="text-[10px] font-black text-indigo-900/30 uppercase tracking-[0.2em]">{getSchoolName(comm.school_id)}</span>
                           </div>
                           <h3 className="text-2xl font-black text-indigo-950 tracking-tighter uppercase leading-none group-hover:text-indigo-600 transition-colors">{comm.title}</h3>
                        </div>

                        {isHidden ? (
                          <div className="p-8 rounded-[2rem] bg-indigo-50/50 border border-indigo-100/50 space-y-4">
                             <div className="flex items-center gap-4">
                                <EyeOff className="h-6 w-6 text-indigo-600 animate-pulse" />
                                <p className="text-sm text-indigo-900/60 font-black uppercase tracking-tighter italic">
                                   {comm.content_preview || "Aviso Oculto. Confirme que você está lendo para ver a mensagem completa."}
                                </p>
                             </div>
                             <Button onClick={() => onConfirmRead(comm.id)} className="h-12 px-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-indigo-100 transition-all active:scale-95">
                                <Zap className="h-4 w-4 mr-2" /> Confirmar e Visualizar Aviso
                             </Button>
                          </div>
                        ) : (
                          <div className="space-y-6">
                             <p className="text-sm font-bold text-indigo-950/70 leading-relaxed uppercase whitespace-pre-line">
                                {comm.message}
                             </p>
                             {comm.requires_read_confirmation && !myRead?.read_confirmed && !isAuthor && (
                               <Button onClick={() => onConfirmRead(comm.id)} variant="outline" className="h-12 px-8 border-indigo-600 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                                  <CheckCircle className="h-4 w-4 mr-2" /> Marcar como Lido Pessoalmente
                               </Button>
                             )}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-indigo-600/5">
                           {[
                             { icon: Users, label: "Enviado por", value: getAuthorName(comm.author_id) },
                             { icon: Clock, label: "Data de Envio", value: format(new Date(comm.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR }) },
                             { icon: Target, label: "Público Alvo", value: comm.target_roles.length > 0 ? comm.target_roles.map(r => ROLE_LABELS[r] || r).join(", ") : "Comunidade Geral" }
                           ].map((item, idx) => (
                             <div key={idx} className="flex items-center gap-2 group/meta">
                                <item.icon className="h-4 w-4 text-indigo-600/30 group-hover/meta:text-indigo-600 transition-colors" />
                                <div className="space-y-0.5">
                                   <span className="text-[9px] font-black text-indigo-900/20 uppercase tracking-widest block">{item.label}</span>
                                   <span className="text-[10px] font-black text-indigo-950/60 uppercase tracking-tighter">{item.value}</span>
                                </div>
                             </div>
                           ))}
                        </div>

                        {isAuthor && comm.requires_read_confirmation && canManage && (
                          <div className="pt-6 space-y-3 bg-slate-50/50 p-6 rounded-[1.5rem] border border-slate-100">
                             <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-2">
                                   <Activity className="h-4 w-4 text-indigo-600/40" />
                                   <span className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest">Controle de Quem Leu</span>
                                </div>
                                <span className="text-xs font-black text-indigo-950 tracking-tighter">{confirmedCount} de {targetCount} Confirmaram ({Math.round((confirmedCount/targetCount)*100)}%)</span>
                             </div>
                             <Progress value={targetCount > 0 ? (confirmedCount / targetCount) * 100 : 0} className="h-2 bg-indigo-600/5" />
                             <Button variant="ghost" onClick={() => onOpenReadDetails(comm.id)} className="h-8 px-4 text-indigo-600 hover:bg-indigo-600/5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all">
                                <Eye className="h-3 w-3 mr-2" /> Ver Lista de Leitores
                             </Button>
                          </div>
                        )}
                     </div>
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
