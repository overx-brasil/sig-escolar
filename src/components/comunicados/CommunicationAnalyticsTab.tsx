import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Eye, Send, Activity, PieChart as PieIcon, BarChart as BarIcon, ChevronDown, ChevronUp } from "lucide-react";
import { format, differenceInHours } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from "recharts";
import { cn } from "@/lib/utils";

const ROLE_LABELS: Record<string, string> = {
  secretaria_educacao: "Secretaria de Educação", diretor: "Diretor", secretario_escolar: "Secretário Escolar",
  professor: "Professor", pai_responsavel: "Pai/Responsável", monitor: "Monitor", contador: "Contador", bibliotecario: "Bibliotecário",
};

const PRIORITY_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  normal: { label: "Normal", bg: "bg-indigo-500/10", text: "text-indigo-600" },
  importante: { label: "Importante", bg: "bg-amber-500/10", text: "text-amber-600" },
  urgente: { label: "Urgente", bg: "bg-rose-500/10", text: "text-rose-600" },
};

interface Props {
  dashboardData: {
    withConfirmation: number;
    readRate: number;
    byPriority: { name: string; value: number; fill: string }[];
    bySchool: { name: string; value: number }[];
  };
  allComms: any[];
  allReads: any[];
  profiles: any[];
  overdueCount: number;
  totalConfirmed: number;
  readDetailsDialog: string | null;
  setReadDetailsDialog: (v: string | null) => void;
  onSendReminder: (comm: any) => void;
}

export default function CommunicationAnalyticsTab({
  dashboardData, allComms, allReads, profiles, overdueCount, totalConfirmed,
  readDetailsDialog, setReadDetailsDialog, onSendReminder,
}: Props) {
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white/90 backdrop-blur-xl p-4 rounded-2xl shadow-premium border border-primary/5 min-w-[150px] animate-in fade-in zoom-in duration-300">
          <p className="text-[10px] font-black text-indigo-900/40 uppercase tracking-widest mb-1">{label || payload[0].name}</p>
          <p className="text-lg font-black text-indigo-950 uppercase tracking-tighter leading-none">{payload[0].value} <span className="text-[10px] text-indigo-600/40">Posts</span></p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
      {/* Charts Section Lucid Art */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-none shadow-premium rounded-[2.5rem] bg-white/40 backdrop-blur-xl overflow-hidden group hover:bg-white transition-all duration-500">
          <CardHeader className="p-8 pb-0">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600/10 flex items-center justify-center text-indigo-600">
                   <PieIcon className="h-5 w-5" />
                </div>
                <CardTitle className="text-[10px] font-black text-indigo-950 uppercase tracking-[0.2em]">Prioridade das Publicações</CardTitle>
             </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie 
                    data={dashboardData.byPriority} 
                    dataKey="value" 
                    nameKey="name" 
                    cx="50%" 
                    cy="50%" 
                    innerRadius={60}
                    outerRadius={80} 
                    paddingAngle={8}
                    stroke="none"
                  >
                    {dashboardData.byPriority.map((e, i) => <Cell key={i} fill={e.fill} className="hover:opacity-80 transition-opacity cursor-pointer" />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-4">
               {dashboardData.byPriority.map((s, i) => (
                 <div key={i} className="text-center space-y-1">
                    <p className="text-[10px] font-black text-indigo-900/30 uppercase tracking-widest">{s.name}</p>
                    <p className="text-xl font-black text-indigo-950 tracking-tighter leading-none">{s.value}</p>
                 </div>
               ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-premium rounded-[2.5rem] bg-white/40 backdrop-blur-xl overflow-hidden group hover:bg-white transition-all duration-500">
          <CardHeader className="p-8 pb-0">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600/10 flex items-center justify-center text-indigo-600">
                   <BarIcon className="h-5 w-5" />
                </div>
                <CardTitle className="text-[10px] font-black text-indigo-950 uppercase tracking-[0.2em]">Volume por Unidade Escolar</CardTitle>
             </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboardData.bySchool} layout="vertical" margin={{ left: -20, right: 20 }}>
                  <defs>
                    <linearGradient id="indigoBar" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#4F46E5" stopOpacity={1}/>
                      <stop offset="100%" stopColor="#818CF8" stopOpacity={1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} strokeOpacity={0.1} />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 9, fontWeight: 900, fill: '#1e1b4b', opacity: 0.4 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(79, 70, 229, 0.05)', radius: 12 }} />
                  <Bar dataKey="value" fill="url(#indigoBar)" radius={[0, 10, 10, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tracking Dossier Section Lucid Art */}
      <Card className="border-none shadow-premium rounded-[3rem] bg-white/60 backdrop-blur-xl overflow-hidden group hover:bg-white transition-all duration-500">
        <CardHeader className="p-10 pb-0">
           <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                 <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-xl shadow-indigo-100">
                    <Activity className="h-6 w-6" />
                 </div>
                 <div>
                    <h3 className="text-xl font-black text-indigo-950 tracking-tighter uppercase leading-none">Acompanhamento de Homologação</h3>
                    <p className="text-[10px] font-bold text-indigo-600/40 uppercase tracking-widest mt-1">Dossier detalhado de leitura por comunicado oficial</p>
                 </div>
              </div>
              <Badge className="bg-emerald-500/10 text-emerald-600 border-none rounded-full px-4 h-8 text-[10px] font-black uppercase tracking-widest">
                 {totalConfirmed} Confirmados
              </Badge>
           </div>
        </CardHeader>
        <CardContent className="p-10 space-y-4">
          {allComms.filter(c => c.requires_read_confirmation).length === 0 ? (
            <div className="py-20 text-center opacity-20 space-y-2">
               <Eye className="h-12 w-12 mx-auto" />
               <p className="text-[10px] font-black uppercase tracking-widest">Nenhum protocolo de confirmação ativo</p>
            </div>
          ) : (
            allComms.filter(c => c.requires_read_confirmation).map(comm => {
              const commReads = allReads.filter(r => r.communication_id === comm.id && r.read_confirmed);
              let targetUsers = profiles;
              if (comm.target_roles?.length > 0) targetUsers = targetUsers.filter((p: any) => comm.target_roles.includes(p.role));
              if (comm.school_id) targetUsers = targetUsers.filter((p: any) => p.school_id === comm.school_id);
              const total = Math.max(targetUsers.length, 1);
              const read = commReads.length;
              const pct = Math.round((read / total) * 100);
              const pc = PRIORITY_CONFIG[comm.priority] || PRIORITY_CONFIG.normal;
              const isExpanded = readDetailsDialog === comm.id;

              return (
                <div key={comm.id} className={cn(
                  "border border-indigo-600/5 rounded-[2rem] overflow-hidden transition-all duration-300",
                  isExpanded ? "bg-indigo-600/[0.03] ring-1 ring-indigo-600/10 shadow-lg" : "bg-white/40 hover:bg-white/80"
                )}>
                  <div className="flex flex-col md:flex-row md:items-center gap-6 p-6 cursor-pointer"
                    onClick={() => setReadDetailsDialog(isExpanded ? null : comm.id)}>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                         <h4 className="text-sm font-black text-indigo-950 uppercase tracking-tighter truncate max-w-[300px]">{comm.title}</h4>
                         <Badge className={cn("rounded-full px-3 h-5 text-[8px] font-black uppercase tracking-widest border-none shadow-sm", pc.bg, pc.text)}>{pc.label}</Badge>
                      </div>
                      <div className="flex items-center gap-4">
                        <Progress value={pct} className="h-2 flex-1 bg-indigo-600/5" />
                        <span className="text-[10px] font-black text-indigo-950/40 uppercase tracking-widest whitespace-nowrap">{read} de {total} ({pct}%)</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 ml-auto md:ml-0">
                      <Button size="sm" variant="ghost" className="h-10 px-4 gap-2 text-indigo-600 hover:bg-indigo-600/5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                        onClick={(e) => { e.stopPropagation(); onSendReminder(comm); }}>
                        <Send className="h-3.5 w-3.5" /> Reenviar Protocolo
                      </Button>
                      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm border border-indigo-600/5 transition-transform group-hover:scale-105">
                         {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </div>
                    </div>
                  </div>
                  
                  {isExpanded && (
                    <div className="border-t border-indigo-600/5 bg-white/40 p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                      {targetUsers.map((user: any) => {
                        const userRead = commReads.find(r => r.user_id === user.id);
                        const confirmed = !!userRead;
                        const hoursSince = differenceInHours(new Date(), new Date(comm.created_at));
                        const isOverdue = !confirmed && hoursSince > 48;
                        return (
                          <div key={user.id} className={cn(
                             "p-4 rounded-2xl border transition-all duration-300 flex items-center justify-between group/user",
                             isOverdue ? "bg-rose-500/5 border-rose-500/20" : confirmed ? "bg-emerald-500/5 border-emerald-500/20" : "bg-white border-indigo-600/5 shadow-sm"
                          )}>
                            <div className="min-w-0">
                               <p className="font-black text-[11px] text-indigo-950 uppercase tracking-tighter truncate">{user.full_name}</p>
                               <p className="text-[9px] font-bold text-indigo-900/30 uppercase tracking-widest truncate">{ROLE_LABELS[user.role] || user.role}</p>
                            </div>
                            {confirmed ? (
                              <div className="flex flex-col items-end gap-1">
                                 <Badge className="bg-emerald-500 text-white border-none text-[8px] font-black rounded-full px-2 h-4">
                                   LIDO
                                 </Badge>
                                 <span className="text-[8px] font-black text-indigo-900/30 uppercase">
                                   {userRead.confirmed_at ? format(new Date(userRead.confirmed_at), "dd/MM HH:mm") : "Confirmado"}
                                 </span>
                              </div>
                            ) : (
                              <Badge variant={isOverdue ? "destructive" : "secondary"} className={cn("text-[8px] font-black px-2 h-4 border-none", 
                                isOverdue ? "bg-rose-600 text-white" : "bg-indigo-600/5 text-indigo-900/40")}>
                                {isOverdue ? "⚠️ BLOQUEADO" : "PENDENTE"}
                              </Badge>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
