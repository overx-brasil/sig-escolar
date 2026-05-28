import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { School, Users, AlertTriangle, CheckCircle, BarChart3, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function EnrollmentVacanciesTab({ schools }: { schools: { id: string; name: string }[] }) {
  const { data: vacancies, isLoading } = useQuery({
    queryKey: ["enrollment-vacancies"],
    queryFn: async () => {
      // Get all active classes with max_students
      const { data: classes } = await supabase
        .from("classes")
        .select("id, name, grade, shift, school_id, max_students")
        .eq("is_active", true)
        .order("name");

      if (!classes?.length) return [];

      // Get enrollment counts per class
      const { data: enrollments } = await supabase
        .from("enrollments")
        .select("class_id")
        .eq("status", "Matriculado");

      const countMap: Record<string, number> = {};
      (enrollments || []).forEach((e) => {
        countMap[e.class_id] = (countMap[e.class_id] || 0) + 1;
      });

      // Group by school
      const schoolMap: Record<string, { school: string; classes: any[]; totalCapacity: number; totalEnrolled: number }> = {};
      
      for (const cls of classes) {
        const schoolName = schools.find(s => s.id === cls.school_id)?.name || "Escola desconhecida";
        if (!schoolMap[cls.school_id]) {
          schoolMap[cls.school_id] = { school: schoolName, classes: [], totalCapacity: 0, totalEnrolled: 0 };
        }
        const enrolled = countMap[cls.id] || 0;
        const capacity = cls.max_students || 30;
        schoolMap[cls.school_id].classes.push({ ...cls, enrolled, capacity, available: capacity - enrolled });
        schoolMap[cls.school_id].totalCapacity += capacity;
        schoolMap[cls.school_id].totalEnrolled += enrolled;
      }

      return Object.entries(schoolMap).map(([id, data]) => ({
        schoolId: id,
        ...data,
        availableTotal: data.totalCapacity - data.totalEnrolled,
        occupancyPct: data.totalCapacity > 0 ? Math.round((data.totalEnrolled / data.totalCapacity) * 100) : 0,
      }));
    },
  });

  if (isLoading) {
    return <div className="space-y-4 grid grid-cols-1">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-[2.5rem]" />)}</div>;
  }

  const totalEnrolled = vacancies?.reduce((s, v) => s + v.totalEnrolled, 0) || 0;
  const totalCapacity = vacancies?.reduce((s, v) => s + v.totalCapacity, 0) || 0;
  const totalAvailable = totalCapacity - totalEnrolled;
  const criticalSchools = vacancies?.filter(v => v.occupancyPct >= 90) || [];

  return (
    <div className="space-y-12 animate-in fade-in duration-700 pb-12">
      {/* KPI Summary Lúcid Art */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { icon: Users, label: "Total de Alunos", value: totalEnrolled, color: "text-indigo-600", bg: "bg-indigo-500/10", border: "border-indigo-500/20", trend: "Sincronizado" },
          { icon: Building2, label: "Capacidade Geral", value: totalCapacity, color: "text-slate-600", bg: "bg-slate-500/10", border: "border-slate-500/20", trend: "Lugares Reais" },
          { icon: CheckCircle, label: "Vagas Remanescentes", value: totalAvailable, color: "text-emerald-600", bg: "bg-emerald-500/10", border: "border-emerald-500/20", trend: "Disponível" },
          { icon: AlertTriangle, label: "Unidades Críticas", value: criticalSchools.length, color: "text-rose-600", bg: "bg-rose-500/10", border: "border-rose-500/20", trend: "Atenção Smed" },
        ].map((item, idx) => (
          <Card key={idx} className="border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] p-6 group hover:bg-white transition-all overflow-hidden relative border-b-4 border-b-transparent hover:border-b-primary/20">
            <div className="flex items-center gap-5 relative z-10">
              <div className={cn("w-16 h-16 rounded-[1.5rem] flex items-center justify-center transition-all group-hover:rotate-6 shadow-soft", item.bg, item.color)}>
                <item.icon className="h-8 w-8" />
              </div>
              <div className="space-y-0.5">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest leading-none mb-1">{item.label}</p>
                <div className="flex items-baseline gap-2">
                   <p className={cn("text-3xl font-black tracking-tighter", item.color)}>{item.value}</p>
                   <Badge className={cn("text-[8px] font-black uppercase px-2 py-0 h-4 border-none shadow-none", item.bg, item.color)}>
                      {item.trend}
                   </Badge>
                </div>
              </div>
            </div>
            <div className={cn("absolute -bottom-8 -right-8 w-32 h-32 rounded-full blur-[3xl] opacity-10 group-hover:scale-150 transition-transform duration-1000", item.bg)} />
          </Card>
        ))}
      </div>

      {/* Per-school dossier cards */}
      <div className="grid grid-cols-1 gap-6">
        {vacancies?.map((v) => (
          <Card key={v.schoolId} className={cn("border border-primary/5 shadow-premium bg-white/70 backdrop-blur-md rounded-[2.5rem] overflow-hidden transition-all hover:shadow-2xl", v.occupancyPct >= 90 && "border-rose-500/30")}>
            <div className="flex flex-col md:flex-row">
               <div className={cn("p-6 md:p-8 flex-shrink-0 w-full md:w-80 border-b md:border-b-0 md:border-r border-primary/5 flex flex-col justify-center relative overflow-hidden", 
                  v.occupancyPct >= 90 ? "bg-rose-500/5 text-rose-900" : "bg-primary/[0.02]")}>
                  
                  <div className="relative z-10 space-y-4">
                     <div className="flex items-center justify-between">
                        <div className={cn("w-12 h-12 rounded-[1.2rem] flex items-center justify-center shadow-inner", 
                           v.occupancyPct >= 90 ? "bg-rose-500/20 text-rose-600" : "bg-white text-primary")}>
                           <School className="h-6 w-6" />
                        </div>
                        <Badge className={cn("rounded-full px-3 py-1 font-black text-[10px] uppercase tracking-widest border-none shadow-sm", 
                           v.occupancyPct >= 90 ? "bg-rose-500 text-white" : 
                           v.occupancyPct >= 70 ? "bg-amber-500 text-white" : "bg-emerald-500 text-white")}>
                           {v.occupancyPct}% Ocupado
                        </Badge>
                     </div>
                     <div>
                        <h3 className="text-xl font-black tracking-tight leading-tight">{v.school}</h3>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mt-1">Ocupação da Escola (Sincronicidade)</p>
                     </div>
                     
                     <div className="space-y-2 pt-4 border-t border-primary/5">
                        <div className="flex justify-between items-center text-xs font-bold">
                           <span className="opacity-70">Alunos Matriculados:</span>
                           <span>{v.totalEnrolled}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs font-bold">
                           <span className="opacity-70">Capacidade Operacional:</span>
                           <span>{v.totalCapacity}</span>
                        </div>
                        <div className={cn("flex justify-between items-center text-xs font-black p-2 rounded-xl mt-2", 
                           v.occupancyPct >= 90 ? "bg-rose-500/10 text-rose-700" : "bg-emerald-500/10 text-emerald-700")}>
                           <span>Vagas Restantes:</span>
                           <span className="text-sm">{v.availableTotal}</span>
                        </div>
                     </div>
                  </div>
                  {v.occupancyPct >= 90 && <AlertTriangle className="absolute -right-6 -bottom-6 h-32 w-32 text-rose-500/5 rotate-12" />}
               </div>
               
               <div className="p-6 md:p-8 flex-grow">
                  <div className="flex items-center justify-between mb-4">
                     <h4 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                        <BarChart3 className="h-3.5 w-3.5" /> Vagas por Turma
                     </h4>
                     <span className="text-[10px] font-black uppercase tracking-widest text-primary/40">{v.classes.length} Turmas</span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                     {v.classes.map((cls: any) => {
                        const pct = cls.capacity > 0 ? Math.round((cls.enrolled / cls.capacity) * 100) : 0;
                        const isFull = pct >= 100;
                        return (
                           <div key={cls.id} className="p-4 rounded-2xl bg-white border border-primary/5 shadow-sm hover:shadow-md transition-shadow group flex flex-col justify-between h-full">
                              <div className="mb-3">
                                 <p className="font-bold text-sm tracking-tight text-foreground group-hover:text-primary transition-colors">{cls.name}</p>
                                 <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">{cls.grade} • {cls.shift}</p>
                              </div>
                              <div className="space-y-2 mt-auto">
                                 <div className="flex justify-between items-end">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/70">Ocupação</span>
                                    <span className={cn("text-xs font-black", isFull ? "text-rose-600" : "text-foreground")}>{cls.enrolled} / {cls.capacity}</span>
                                 </div>
                                 <Progress 
                                    value={pct} 
                                    className={cn("h-1.5", isFull && "[&>div]:bg-rose-500")}
                                 />
                              </div>
                           </div>
                        );
                     })}
                  </div>
               </div>
            </div>
          </Card>
        ))}
      </div>

      {(!vacancies || vacancies.length === 0) && (
         <div className="py-24 text-center space-y-4 bg-white/40 backdrop-blur-md rounded-[2.5rem] border border-dashed border-primary/10">
            <div className="w-20 h-20 rounded-full bg-primary/5 mx-auto flex items-center justify-center text-primary/20">
               <School className="h-10 w-10" />
            </div>
            <p className="font-black text-muted-foreground uppercase tracking-[0.2em] text-xs">Nenhuma turma ativa vinculada a essas unidades de ensino.</p>
         </div>
      )}
    </div>
  );
}
