import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ShieldCheck, UserCheck, Award, Search, FileText, ChevronRight, Sparkles, Database, LayoutDashboard, Bell, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTransition } from "@/components/ui/page-transition";
import ProbationEvaluationForm from "@/components/professores/ProbationEvaluationForm";

export default function ProbationPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSchedule, setSelectedSchedule] = useState<{ id: string, teacherId: string, teacherName: string } | null>(null);

  const { data: probations, isLoading } = useQuery({
    queryKey: ["probation-schedules"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("probation_schedule")
        .select(`
          *,
          teachers(full_name, cpf, formation)
        `)
        .order("data_admissao", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const filteredProbations = probations?.filter(p => 
    p.teachers?.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const emEstagio = probations?.filter(p => p.status_geral === "em_estagio").length || 0;
  const aprovados = probations?.filter(p => p.status_geral === "aprovado").length || 0;
  const aguardandoAvaliacao = probations?.filter(p => p.status_geral === "em_estagio" && new Date(p.avaliacao_1_prazo) < new Date()).length || 0;

  return (
    <PageTransition>
      <div className="p-6 max-w-[1600px] mx-auto space-y-10 pb-12 animate-in fade-in duration-700">
        
        {/* Premium Header */}
        <div className="bg-slate-950 p-10 rounded-[3rem] text-white shadow-premium relative overflow-hidden group flex flex-col md:flex-row items-center gap-10 border border-white/10">
           <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-primary/5 to-transparent pointer-events-none" />
           
           <div className="w-24 h-24 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center text-white shadow-[0_20px_50px_rgba(79,70,229,0.3)] shrink-0 relative z-10 group-hover:rotate-6 transition-transform duration-500">
              <ShieldCheck className="h-12 w-12" />
           </div>

           <div className="flex-1 space-y-2 relative z-10 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                 <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 rounded-full px-4 py-1 text-[9px] font-black uppercase tracking-[0.2em]">
                    Gestão de Carreira
                 </Badge>
                 <span className="h-1 w-1 rounded-full bg-slate-700" />
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Lei 8.112 / Art. 20</span>
              </div>
              <h1 className="text-4xl font-black tracking-tighter uppercase leading-none text-white">
                 Estágio <span className="text-indigo-400 italic font-medium">Probatório</span>
              </h1>
              <p className="text-sm text-slate-400 font-medium max-w-2xl leading-relaxed italic text-balance">
                 Acompanhamento rigoroso e automatizado das avaliações de desempenho dos novos servidores municipais.
              </p>
           </div>

           <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10">
              <div className="px-8 py-5 rounded-[2rem] bg-white/5 border border-white/10 text-center backdrop-blur-md">
                 <p className="text-[8px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">Status Global</p>
                 <div className="flex items-center gap-2 text-emerald-400 font-black uppercase text-xs tracking-widest leading-none">
                    <Database className="h-4 w-4" /> 100% Sincronizado
                 </div>
              </div>
           </div>

           <Sparkles className="absolute -right-20 -bottom-20 h-80 w-80 text-white/[0.02] group-hover:rotate-45 transition-transform duration-1000" />
        </div>

        {/* KPIs Station */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
           {[
              { label: "Em Período de Estágio", value: emEstagio, icon: Clock, color: "indigo", bg: "bg-indigo-500/10", border: "border-indigo-500/20", text: "text-indigo-600" },
              { label: "Aprovações Efetuadas", value: aprovados, icon: Award, color: "emerald", bg: "bg-emerald-500/10", border: "border-emerald-500/20", text: "text-emerald-600" },
              { label: "Alertas de Prazo", value: aguardandoAvaliacao, icon: Bell, color: "amber", bg: "bg-amber-500/10", border: "border-amber-500/20", text: "text-amber-600" },
              { label: "Servidores Ativos", value: probations?.length || 0, icon: UserCheck, color: "slate", bg: "bg-slate-500/10", border: "border-slate-500/20", text: "text-slate-600" }
           ].map((kpi, i) => (
              <Card key={i} className={`border-none shadow-sm ${kpi.bg} relative overflow-hidden group`}>
                 <CardHeader className="pb-2">
                    <CardDescription className={`font-black uppercase tracking-[0.15em] text-[9px] ${kpi.text} flex items-center gap-2`}>
                       <kpi.icon className="h-3 w-3" /> {kpi.label}
                    </CardDescription>
                    <CardTitle className={`text-4xl font-black ${kpi.text} tracking-tighter`}>{kpi.value}</CardTitle>
                 </CardHeader>
                 <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
                    <kpi.icon className="h-24 w-24" />
                 </div>
              </Card>
           ))}
        </div>

        {/* Search & Actions Bar */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white/40 backdrop-blur-md p-4 rounded-[2rem] border border-slate-200">
           <div className="relative w-full md:w-96">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Buscar por nome ou CPF..." 
                className="pl-11 h-12 bg-white border-slate-200 rounded-2xl text-xs font-bold uppercase tracking-widest focus:ring-indigo-500/20"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
           </div>
           <div className="flex gap-3 w-full md:w-auto">
              <Button variant="outline" className="flex-1 md:flex-none h-12 px-6 rounded-2xl border-slate-200 font-black text-[10px] uppercase tracking-widest text-slate-600 hover:bg-slate-50">
                 <FileText className="h-4 w-4 mr-2" /> Exportar Relatório
              </Button>
           </div>
        </div>

        {/* Main Data Station */}
        <Card className="border-slate-200 shadow-xl rounded-[2.5rem] overflow-hidden bg-white">
          <CardHeader className="border-b border-slate-100 bg-slate-50/50 p-8">
            <div className="flex justify-between items-center">
               <div>
                  <CardTitle className="text-xl font-black text-slate-800 uppercase tracking-tight">Cronograma de Avaliações</CardTitle>
                  <CardDescription className="text-xs font-medium text-slate-500">Monitoramento de prazos para os ciclos de 12, 24 e 36 meses.</CardDescription>
               </div>
               <Badge className="bg-indigo-600 text-white border-none font-black text-[9px] px-3 py-1 uppercase tracking-widest">Ativo</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="h-64 flex flex-col items-center justify-center gap-4 text-slate-400">
                 <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                 <span className="text-[10px] font-black uppercase tracking-widest animate-pulse">Sincronizando Base de Dados...</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/50 hover:bg-slate-50/50 border-none">
                      <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Servidor</TableHead>
                      <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Admissão</TableHead>
                      <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">12 Meses</TableHead>
                      <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">24 Meses</TableHead>
                      <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">36 Meses</TableHead>
                      <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</TableHead>
                      <TableHead className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProbations?.map((prob) => (
                      <TableRow key={prob.id} className="group hover:bg-slate-50 transition-colors border-slate-50">
                        <TableCell className="px-8 py-6">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs group-hover:scale-110 transition-transform">
                                 {prob.teachers?.full_name?.split(" ").map((n:any) => n[0]).join("").slice(0, 2).toUpperCase()}
                              </div>
                              <div>
                                 <p className="text-sm font-black text-slate-800">{prob.teachers?.full_name}</p>
                                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">CPF: {prob.teachers?.cpf || "---"}</p>
                              </div>
                           </div>
                        </TableCell>
                        <TableCell className="px-8 py-6 text-xs font-bold text-slate-600">{new Date(prob.data_admissao).toLocaleDateString()}</TableCell>
                        <TableCell className="px-8 py-6">
                           <Badge variant="outline" className={`text-[9px] font-black uppercase border-slate-200 ${new Date(prob.avaliacao_1_prazo) < new Date() ? 'text-rose-500 bg-rose-50' : 'text-slate-500'}`}>
                              {new Date(prob.avaliacao_1_prazo).toLocaleDateString()}
                           </Badge>
                        </TableCell>
                        <TableCell className="px-8 py-6">
                           <Badge variant="outline" className="text-[9px] font-black uppercase border-slate-200 text-slate-500">
                              {new Date(prob.avaliacao_2_prazo).toLocaleDateString()}
                           </Badge>
                        </TableCell>
                        <TableCell className="px-8 py-6">
                           <Badge variant="outline" className="text-[9px] font-black uppercase border-slate-200 text-slate-500">
                              {new Date(prob.avaliacao_3_prazo).toLocaleDateString()}
                           </Badge>
                        </TableCell>
                        <TableCell className="px-8 py-6">
                          <Badge className={`border-none font-black uppercase text-[9px] tracking-widest ${prob.status_geral === "aprovado" ? "bg-emerald-50 text-emerald-600" : "bg-indigo-50 text-indigo-600"}`}>
                            {prob.status_geral?.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-8 py-6 text-right">
                          <Button 
                            variant="outline"
                            className="h-9 px-4 rounded-xl border-indigo-100 text-indigo-600 font-black text-[10px] uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                            onClick={() => setSelectedSchedule({
                               id: prob.id,
                               teacherId: prob.teacher_id,
                               teacherName: prob.teachers?.full_name || "Desconhecido"
                            })}
                          >
                             Avaliar <ChevronRight className="h-3 w-3 ml-2" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {(!filteredProbations || filteredProbations.length === 0) && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-16">
                           <div className="flex flex-col items-center gap-4 text-slate-300">
                              <Search className="h-12 w-12" />
                              <p className="text-xs font-black uppercase tracking-widest">Nenhum servidor encontrado com estes termos</p>
                           </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Strategical Insight Footer */}
        <div className="bg-slate-50 p-10 rounded-[3rem] border border-slate-200 flex flex-col md:flex-row items-center gap-10">
           <div className="w-20 h-20 rounded-[2rem] bg-slate-900 flex items-center justify-center text-white shrink-0">
              <LayoutDashboard className="h-10 w-10" />
           </div>
           <div className="space-y-2">
              <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Conformidade Legal & Gestão de Pessoas</h3>
              <p className="text-sm text-slate-500 font-medium leading-relaxed italic">
                 "O estágio probatório é o pilar da excelência no serviço público. Nossa plataforma garante que nenhum prazo seja perdido e que cada avaliação seja fundamentada em critérios objetivos, protegendo tanto a administração quanto o servidor."
              </p>
           </div>
        </div>

        {selectedSchedule && (
           <ProbationEvaluationForm 
             open={!!selectedSchedule} 
             onOpenChange={(open) => !open && setSelectedSchedule(null)}
             scheduleId={selectedSchedule.id}
             teacherId={selectedSchedule.teacherId}
             teacherName={selectedSchedule.teacherName}
             onSuccess={() => setSelectedSchedule(null)}
           />
        )}
       </div>
     </PageTransition>
   );
 }
