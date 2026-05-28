import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface HeatmapProps {
  schoolId?: string;
  academicYear: number;
}

const MONTHS = [
  { value: 1, label: "Jan" }, { value: 2, label: "Fev" }, { value: 3, label: "Mar" },
  { value: 4, label: "Abr" }, { value: 5, label: "Mai" }, { value: 6, label: "Jun" },
  { value: 7, label: "Jul" }, { value: 8, label: "Ago" }, { value: 9, label: "Set" },
  { value: 10, label: "Out" }, { value: 11, label: "Nov" }, { value: 12, label: "Dez" },
];

function getCellColor(pct: number | null): string {
  if (pct === null) return "bg-muted";
  if (pct >= 95) return "bg-emerald-200 dark:bg-emerald-900";
  if (pct >= 90) return "bg-emerald-300 dark:bg-emerald-800";
  if (pct >= 85) return "bg-lime-200 dark:bg-lime-800";
  if (pct >= 80) return "bg-yellow-200 dark:bg-yellow-800";
  if (pct >= 75) return "bg-orange-200 dark:bg-orange-800";
  if (pct >= 70) return "bg-orange-300 dark:bg-orange-700";
  return "bg-red-300 dark:bg-red-800";
}

function getCellTextColor(pct: number | null): string {
  if (pct === null) return "text-muted-foreground";
  if (pct >= 85) return "text-emerald-900 dark:text-emerald-100";
  if (pct >= 75) return "text-yellow-900 dark:text-yellow-100";
  return "text-red-900 dark:text-red-100";
}

export default function AttendanceHeatmap({ schoolId, academicYear }: HeatmapProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>("all");

  // Fetch classes
  const { data: classes = [] } = useQuery({
    queryKey: ["heatmap-classes", schoolId, academicYear],
    queryFn: async () => {
      let q = supabase
        .from("classes")
        .select("id, name, grade, education_level, school_id, schools(name)")
        .eq("academic_year", academicYear)
        .eq("is_active", true)
        .order("name");
      if (schoolId && schoolId !== "all") q = q.eq("school_id", schoolId);
      const { data } = await q;
      return data || [];
    },
  });

  // Fetch attendance for the year
  const { data: attendance = [], isLoading } = useQuery({
    queryKey: ["heatmap-attendance", schoolId, academicYear],
    queryFn: async () => {
      const classIds = classes.map((c) => c.id);
      if (classIds.length === 0) return [];
      const startDate = `${academicYear}-01-01`;
      const endDate = `${academicYear}-12-31`;
      const { data } = await supabase
        .from("attendance")
        .select("class_id, date, status")
        .in("class_id", classIds)
        .gte("date", startDate)
        .lte("date", endDate);
      return data || [];
    },
    enabled: classes.length > 0,
  });

  // Build heatmap data: class × month → frequency %
  const heatmapData = useMemo(() => {
    const map = new Map<string, { present: number; total: number }>();

    attendance.forEach((a) => {
      const month = new Date(a.date + "T00:00:00").getMonth() + 1;
      const key = `${a.class_id}-${month}`;
      if (!map.has(key)) map.set(key, { present: 0, total: 0 });
      const entry = map.get(key)!;
      entry.total++;
      if (a.status === "Presente") entry.present++;
    });

    return classes.map((cls) => {
      const months: (number | null)[] = [];
      const _activeMonths = selectedMonth === "all"
        ? MONTHS.map((m) => m.value)
        : [parseInt(selectedMonth)];

      for (const m of MONTHS) {
        if (selectedMonth !== "all" && m.value !== parseInt(selectedMonth)) {
          months.push(null);
          continue;
        }
        const key = `${cls.id}-${m.value}`;
        const entry = map.get(key);
        months.push(entry && entry.total > 0 ? Math.round((entry.present / entry.total) * 100) : null);
      }

      const allValues = months.filter((v) => v !== null) as number[];
      const avg = allValues.length > 0 ? Math.round(allValues.reduce((a, b) => a + b, 0) / allValues.length) : null;

      return {
        classId: cls.id,
        className: cls.name,
        grade: cls.grade,
        schoolName: (cls as any).schools?.name || "",
        months,
        avg,
      };
    });
  }, [classes, attendance, selectedMonth]);

  // Column averages
  const columnAverages = useMemo(() => {
    return MONTHS.map((_, idx) => {
      const values = heatmapData.map((r) => r.months[idx]).filter((v) => v !== null) as number[];
      return values.length > 0 ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
    });
  }, [heatmapData]);

  if (isLoading) {
    return <Skeleton className="h-96" />;
  }

  const displayMonths = selectedMonth === "all"
    ? MONTHS
    : MONTHS.filter((m) => m.value === parseInt(selectedMonth));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-foreground">Mapa de Calor — Frequência</CardTitle>
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Mês" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os meses</SelectItem>
            {MONTHS.map((m) => (
              <SelectItem key={m.value} value={String(m.value)}>{m.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {heatmapData.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhuma turma encontrada para o filtro selecionado.
          </p>
        ) : (
          <>
            {/* Legend */}
            <div className="flex items-center gap-2 mb-4 text-xs text-muted-foreground flex-wrap">
              <span>Legenda:</span>
              {[
                { label: "≥95%", cls: "bg-emerald-200" },
                { label: "90-94%", cls: "bg-emerald-300" },
                { label: "85-89%", cls: "bg-lime-200" },
                { label: "80-84%", cls: "bg-yellow-200" },
                { label: "75-79%", cls: "bg-orange-200" },
                { label: "70-74%", cls: "bg-orange-300" },
                { label: "<70%", cls: "bg-red-300" },
              ].map((l) => (
                <div key={l.label} className="flex items-center gap-1">
                  <div className={cn("h-3 w-5 rounded-sm", l.cls)} />
                  <span>{l.label}</span>
                </div>
              ))}
              <div className="flex items-center gap-1">
                <div className="h-3 w-5 rounded-sm bg-muted" />
                <span>Sem dados</span>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <TooltipProvider delayDuration={100}>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr>
                      <th className="text-left p-2 font-medium text-muted-foreground border-b border-border min-w-[160px]">
                        Turma
                      </th>
                      {displayMonths.map((m) => (
                        <th key={m.value} className="text-center p-2 font-medium text-muted-foreground border-b border-border w-12">
                          {m.label}
                        </th>
                      ))}
                      <th className="text-center p-2 font-medium text-muted-foreground border-b border-border w-14">
                        Média
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {heatmapData.map((row) => (
                      <tr key={row.classId} className="border-b border-border/50">
                        <td className="p-2 font-medium text-foreground">
                          <div>{row.className}</div>
                          {schoolId === "all" && (
                            <div className="text-muted-foreground text-[10px]">{row.schoolName}</div>
                          )}
                        </td>
                        {displayMonths.map((m) => {
                          const idx = m.value - 1;
                          const val = row.months[idx];
                          return (
                            <td key={m.value} className="p-1 text-center">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div
                                    className={cn(
                                      "rounded-md py-1.5 px-1 font-semibold cursor-default transition-colors",
                                      getCellColor(val),
                                      getCellTextColor(val)
                                    )}
                                  >
                                    {val !== null ? `${val}%` : "—"}
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{row.className} — {m.label}: {val !== null ? `${val}% de frequência` : "Sem dados"}</p>
                                </TooltipContent>
                              </Tooltip>
                            </td>
                          );
                        })}
                        <td className="p-1 text-center">
                          <div
                            className={cn(
                              "rounded-md py-1.5 px-1 font-bold",
                              getCellColor(row.avg),
                              getCellTextColor(row.avg)
                            )}
                          >
                            {row.avg !== null ? `${row.avg}%` : "—"}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {/* Footer averages */}
                    <tr className="border-t-2 border-border font-bold">
                      <td className="p-2 text-foreground">Média da Rede</td>
                      {displayMonths.map((m) => {
                        const idx = m.value - 1;
                        const val = columnAverages[idx];
                        return (
                          <td key={m.value} className="p-1 text-center">
                            <div
                              className={cn(
                                "rounded-md py-1.5 px-1",
                                getCellColor(val),
                                getCellTextColor(val)
                              )}
                            >
                              {val !== null ? `${val}%` : "—"}
                            </div>
                          </td>
                        );
                      })}
                      <td className="p-1 text-center">
                        {(() => {
                          const allAvgs = columnAverages.filter((v) => v !== null) as number[];
                          const total = allAvgs.length > 0 ? Math.round(allAvgs.reduce((a, b) => a + b, 0) / allAvgs.length) : null;
                          return (
                            <div className={cn("rounded-md py-1.5 px-1", getCellColor(total), getCellTextColor(total))}>
                              {total !== null ? `${total}%` : "—"}
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </TooltipProvider>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
