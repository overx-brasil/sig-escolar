import { MetricKPICard } from "@/components/dashboard/MetricKPICard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { FileText, Users, UserX, ShieldCheck, Search, Home, Phone, HeartHandshake, ArrowRight, Activity, Zap, BarChart as BarChartIcon } from "lucide-react";
import { exportToPdf } from "@/lib/exportPdf";
import { cn } from "@/lib/utils";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

interface Props {
  students: any[] | undefined;
  monthlySummary: any[];
  getStudentFrequency: (id: string) => number | null;
  classes: any[] | undefined;
  classId: string;
}

export default function AttendanceReportTab({ students, monthlySummary, getStudentFrequency, classes, classId }: Props) {
  const totalStudents = students?.length || 0;
  const totalRecords = monthlySummary.length;
  const totalPresent = monthlySummary.filter((a: any) => a.status === "Presente" || a.status === "Falta Justificada").length;
  const totalAbsent = monthlySummary.filter((a: any) => a.status === "Falta").length;
  const overallPct = totalRecords ? Math.round((totalPresent / totalRecords) * 100) : 0;

  const infrequentStudents = students?.filter((s: any) => {
    const freq = getStudentFrequency(s.id);
    return freq !== null && freq < 75;
  }) || [];

  const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const monthlyChartData = monthNames.map((name, i) => {
    const monthRecords = monthlySummary.filter((a: any) => new Date(a.date + "T12:00:00").getMonth() === i);
    const total = monthRecords.length;
    const present = monthRecords.filter((a: any) => a.status === "Presente" || a.status === "Falta Justificada").length;
    return { name, presenca: total ? Math.round((present / total) * 100) : 0, total };
  });

  const pieData = totalRecords > 0 ? [
    { name: "Presente", value: totalPresent, color: "hsl(145, 70%, 36%)" },
    { name: "Falta", value: totalAbsent, color: "hsl(0, 72%, 56%)" },
    { name: "Justificada", value: totalRecords - totalPresent - totalAbsent, color: "hsl(40, 65%, 47%)" },
  ].filter(d => d.value > 0) : [];

  return (
    <div className="space-y-4">
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricKPICard title="Taxa de Presença" value={`${overallPct}%`} icon={Activity} color="indigo" trend={{ value: 2.1, isPositive: true }} />
        <MetricKPICard title="Total de Registros" value={totalRecords.toLocaleString("pt-BR")} icon={FileText} color="slate" />
        <MetricKPICard title="Alunos Críticos" value={String(infrequentStudents.length)} icon={UserX} color={infrequentStudents.length > 0 ? "rose" : "emerald"} trend={infrequentStudents.length > 0 ? { value: infrequentStudents.length, isPositive: false } : undefined} />
        <MetricKPICard title="Matrículas Ativas" value={String(totalStudents)} icon={Users} color="indigo" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Card className="lg:col-span-8 border-none bg-white/50 backdrop-blur-xl rounded-[2.5rem] shadow-premium overflow-hidden">
          <CardHeader className="p-8 pb-4">
             <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-3">
                <BarChart className="h-5 w-5 text-indigo-600" /> Curva de Assiduidade Mensal
             </CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                <RechartsTooltip 
                   contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                   cursor={{ fill: '#f1f5f9' }}
                />
                <Bar dataKey="presenca" name="Presença %" fill="hsl(var(--primary))" radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 border-none bg-white/50 backdrop-blur-xl rounded-[2.5rem] shadow-premium overflow-hidden">
          <CardHeader className="p-8 pb-4">
             <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-3">
                <Zap className="h-5 w-5 text-amber-500" /> Status de Engajamento
             </CardTitle>
          </CardHeader>
          <CardContent className="p-8 flex flex-col items-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5}>
                    {pieData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <RechartsTooltip />
                  <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="py-20 text-center space-y-4">
                 <Search className="h-12 w-12 text-slate-200 mx-auto" />
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sem dados no período</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {infrequentStudents.length > 0 && (
        <Card className="border-none bg-rose-600 text-white rounded-[3rem] shadow-premium overflow-hidden relative group">
          <CardHeader className="p-10 pb-6 relative z-10">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <CardTitle className="text-2xl font-black tracking-tighter uppercase flex items-center gap-3">
                  <ShieldCheck className="h-7 w-7 text-white animate-bounce" /> Protocolo de Busca Ativa
                </CardTitle>
                <CardDescription className="text-white/60 font-medium italic">Gap #96: Monitoramento de risco crítico de abandono escolar (&lt; 75%)</CardDescription>
              </div>
              <Badge className="bg-white/10 text-white border-white/20 rounded-full px-4 text-[10px] font-black uppercase tracking-widest">Ação Necessária</Badge>
            </div>
          </CardHeader>
          <CardContent className="px-10 pb-10 relative z-10 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {infrequentStudents.map((s: any) => {
                const freq = getStudentFrequency(s.id) || 0;
                return (
                  <div key={s.id} className="p-6 rounded-[2rem] bg-white/10 backdrop-blur-md border border-white/10 flex flex-col gap-5 hover:bg-white/20 transition-all group/item">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-white text-rose-600 flex items-center justify-center font-black text-lg">
                           {s.full_name?.charAt(0)}
                        </div>
                        <div>
                           <p className="text-sm font-black uppercase tracking-tight">{s.full_name}</p>
                           <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Matrícula: {s.id.slice(0, 8)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                         <p className="text-2xl font-black tracking-tighter text-white leading-none">{freq}%</p>
                         <p className="text-[9px] font-black text-rose-200 uppercase tracking-widest mt-1">Frequência</p>
                      </div>
                    </div>

                    <div className="h-2 w-full bg-black/10 rounded-full overflow-hidden shadow-inner">
                       <div className="h-full bg-white rounded-full transition-all duration-1000" style={{ width: `${freq}%` }} />
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                       <Button size="sm" variant="ghost" className="bg-white/5 hover:bg-white/20 text-white border-none rounded-xl text-[9px] font-black uppercase tracking-widest h-9 flex-1 gap-2">
                          <Phone className="h-3 w-3" /> Ligar Pais
                       </Button>
                       <Button size="sm" variant="ghost" className="bg-white/5 hover:bg-white/20 text-white border-none rounded-xl text-[9px] font-black uppercase tracking-widest h-9 flex-1 gap-2">
                          <Home className="h-3 w-3" /> Visita Domiciliar
                       </Button>
                       <Button size="sm" className="bg-white text-rose-600 hover:bg-white/90 rounded-xl text-[9px] font-black uppercase tracking-widest h-9 gap-2">
                          <HeartHandshake className="h-3 w-3" /> Acionar CRAS
                       </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
          <Search className="absolute -right-10 -bottom-10 h-64 w-64 text-white/5 group-hover:rotate-12 transition-transform duration-1000" />
        </Card>
      )}

      {students && students.length > 0 && (
        <Card className="border-none bg-white/50 backdrop-blur-xl rounded-[3rem] shadow-premium overflow-hidden">
          <CardHeader className="p-10 pb-6 flex flex-row items-center justify-between">
            <div className="space-y-1">
              <CardTitle className="text-xl font-black text-slate-900 tracking-tighter uppercase flex items-center gap-3">
                <Users className="h-6 w-6 text-indigo-600" /> Frequência Individual (30 dias)
              </CardTitle>
              <CardDescription className="text-xs font-medium italic">Detalhamento nominal com status de regularidade pedagógica.</CardDescription>
            </div>
            <Button variant="outline" size="sm" className="rounded-xl border-slate-200 text-slate-600 font-black uppercase text-[10px] tracking-widest gap-2 hover:bg-slate-50 transition-all" onClick={() => {
              const selectedClass = classes?.find(c => c.id === classId);
              exportToPdf({
                title: "Relatório de Frequência Individual",
                subtitle: `Turma: ${selectedClass?.name} | Ano: ${new Date().getFullYear()}`,
                filename: `frequencia_individual_${classId}.pdf`,
                headers: ["Aluno", "Frequência %", "Status"],
                rows: students.map((s: any) => {
                  const freq = getStudentFrequency(s.id);
                  return [s.full_name, freq !== null ? `${freq}%` : "Sem dados", freq !== null && freq < 75 ? "Infrequente" : "Regular"];
                }),
              });
            }}>
              <FileText className="h-4 w-4" /> Exportar PDF
            </Button>
          </CardHeader>
          <CardContent className="px-10 pb-10">
            <div className="rounded-[2rem] border border-primary/5 overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow className="border-none">
                    <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 py-6 pl-8">Estudante</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 py-6">Performance</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 py-6 text-right">%</TableHead>
                    <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 py-6 text-right pr-8">Governança</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((s: any) => {
                    const freq = getStudentFrequency(s.id);
                    return (
                      <TableRow key={s.id} className="border-primary/5 hover:bg-slate-50/50 transition-colors">
                        <TableCell className="py-6 pl-8">
                           <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-400 uppercase">
                                 {s.full_name?.charAt(0)}
                              </div>
                              <span className="font-black text-slate-900 uppercase tracking-tight text-xs">{s.full_name}</span>
                           </div>
                        </TableCell>
                        <TableCell className="py-6">
                           <div className="w-48">
                              <Progress value={freq || 0} className={cn("h-1.5", (freq || 0) < 75 ? "bg-rose-100 [&>div]:bg-rose-500" : "bg-emerald-100 [&>div]:bg-emerald-500")} />
                           </div>
                        </TableCell>
                        <TableCell className="py-6 text-right font-black text-slate-950 tracking-tighter">
                           {freq !== null ? `${freq}%` : "—"}
                        </TableCell>
                        <TableCell className="py-6 text-right pr-8">
                          {freq !== null && freq < 75 ? (
                            <Badge className="bg-rose-50 text-rose-600 border-rose-100 rounded-full px-3 text-[8px] font-black uppercase tracking-widest animate-pulse">Crítico</Badge>
                          ) : (
                            <Badge variant="outline" className="text-[8px] font-black uppercase tracking-widest text-emerald-600 border-emerald-100 bg-emerald-50 rounded-full px-3">Regular</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  );
}
