import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight, Clock, GraduationCap, BookOpen, Target, Lightbulb } from "lucide-react";
import QueryStateHandler from "@/components/QueryStateHandler";

const AXIS_META: Record<string, { label: string; hours: number; color: string; bgColor: string; borderColor: string }> = {
  CD: { label: "Cultura Digital", hours: 480, color: "text-purple-700", bgColor: "bg-purple-50", borderColor: "border-purple-300" },
  TD: { label: "Tecnologia Digital", hours: 440, color: "text-blue-700", bgColor: "bg-blue-50", borderColor: "border-blue-300" },
  PC: { label: "Pensamento Computacional", hours: 520, color: "text-green-700", bgColor: "bg-green-50", borderColor: "border-green-300" },
};

const TEACHER_BADGE: Record<string, string> = {
  "Básico": "bg-emerald-100 text-emerald-800",
  "Intermediário": "bg-amber-100 text-amber-800",
  "Avançado": "bg-red-100 text-red-800",
};

interface CurricularUnit {
  id: string;
  code: string;
  axis_code: string;
  name: string;
  workload_hours: number;
  is_essential: boolean;
  competency: string | null;
  knowledge_items: string[];
  skills_items: string[];
  attitudes_items: string[];
  teacher_tech_level: string | null;
  themes: string[] | null;
}

export default function CurriculoEnsinoMedioTab() {
  const [selectedAxis, setSelectedAxis] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"all" | "essential" | "elective">("all");
  const [expandedUCs, setExpandedUCs] = useState<Set<string>>(new Set());

  const ucsQuery = useQuery({
    queryKey: ["cieb_curricular_units"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cieb_curricular_units").select("*").order("axis_code").order("is_essential", { ascending: false }).order("name");
      if (error) throw error;
      return (data || []) as CurricularUnit[];
    },
  });

  const filtered = useMemo(() => {
    let items = ucsQuery.data || [];
    if (selectedAxis) items = items.filter(u => u.axis_code === selectedAxis);
    if (filterType === "essential") items = items.filter(u => u.is_essential);
    if (filterType === "elective") items = items.filter(u => !u.is_essential);
    return items;
  }, [ucsQuery.data, selectedAxis, filterType]);

  const toggleExpand = (code: string) => {
    setExpandedUCs(prev => {
      const next = new Set(prev);
      next.has(code) ? next.delete(code) : next.add(code);
      return next;
    });
  };

  const stats = useMemo(() => {
    const all = ucsQuery.data || [];
    return {
      total: all.length,
      essential: all.filter(u => u.is_essential).length,
      elective: all.filter(u => !u.is_essential).length,
      totalHours: all.reduce((s, u) => s + u.workload_hours, 0),
    };
  }, [ucsQuery.data]);

  return (
    <QueryStateHandler isLoading={ucsQuery.isLoading} isError={!!ucsQuery.error} error={ucsQuery.error} isEmpty={!ucsQuery.data?.length}>
      <div className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="border-primary/20">
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-bold text-primary">{stats.total}</p>
              <p className="text-xs text-muted-foreground">Unidades Curriculares</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-bold text-foreground">{stats.essential}</p>
              <p className="text-xs text-muted-foreground">Essenciais</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-bold text-foreground">{stats.elective}</p>
              <p className="text-xs text-muted-foreground">Eletivas</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-bold text-foreground">{stats.totalHours}h</p>
              <p className="text-xs text-muted-foreground">Carga Horária Total</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-sm font-medium text-muted-foreground">Eixo:</span>
          {Object.entries(AXIS_META).map(([code, meta]) => (
            <Button
              key={code}
              variant={selectedAxis === code ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedAxis(selectedAxis === code ? null : code)}
              className="text-xs"
            >
              {meta.label}
            </Button>
          ))}
          <Separator orientation="vertical" className="h-6 mx-2" />
          <span className="text-sm font-medium text-muted-foreground">Tipo:</span>
          {[
            { value: "all" as const, label: "Todas" },
            { value: "essential" as const, label: "Essenciais" },
            { value: "elective" as const, label: "Eletivas" },
          ].map(opt => (
            <Button
              key={opt.value}
              variant={filterType === opt.value ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterType(opt.value)}
              className="text-xs"
            >
              {opt.label}
            </Button>
          ))}
        </div>

        {/* Axis overview cards */}
        {!selectedAxis && (
          <div className="grid md:grid-cols-3 gap-3">
            {Object.entries(AXIS_META).map(([code, meta]) => {
              const axisUcs = (ucsQuery.data || []).filter(u => u.axis_code === code);
              const essential = axisUcs.filter(u => u.is_essential);
              const elective = axisUcs.filter(u => !u.is_essential);
              return (
                <Card key={code} className={`${meta.bgColor} ${meta.borderColor} border cursor-pointer hover:shadow-md transition-shadow`} onClick={() => setSelectedAxis(code)}>
                  <CardHeader className="pb-2">
                    <CardTitle className={`text-sm ${meta.color}`}>{meta.label}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" /> {meta.hours}h total
                    </div>
                    <p className="text-xs"><strong>{essential.length}</strong> essenciais · <strong>{elective.length}</strong> eletivas</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* UC cards */}
        <div className="space-y-3">
          {filtered.map(uc => {
            const axisMeta = AXIS_META[uc.axis_code] || AXIS_META.CD;
            const expanded = expandedUCs.has(uc.code);
            return (
              <Collapsible key={uc.code} open={expanded} onOpenChange={() => toggleExpand(uc.code)}>
                <Card className={`${uc.is_essential ? `${axisMeta.bgColor} ${axisMeta.borderColor} border` : "border border-dashed border-muted-foreground/30"}`}>
                  <CollapsibleTrigger className="w-full text-left">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {expanded ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                          <div>
                            <CardTitle className="text-sm">{uc.name}</CardTitle>
                            <p className="text-xs text-muted-foreground mt-0.5 font-normal">{uc.competency}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant={uc.is_essential ? "default" : "outline"} className="text-[10px]">
                            {uc.is_essential ? "Essencial" : "Eletiva"}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px]">
                            <Clock className="h-3 w-3 mr-0.5" /> {uc.workload_hours}h
                          </Badge>
                          {uc.teacher_tech_level && (
                            <Badge className={`text-[10px] ${TEACHER_BADGE[uc.teacher_tech_level] || ""}`}>
                              <GraduationCap className="h-3 w-3 mr-0.5" /> {uc.teacher_tech_level}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="pt-0 space-y-3">
                      <Separator />
                      {uc.themes && uc.themes.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">Temáticas</p>
                          <div className="flex flex-wrap gap-1">
                            {uc.themes.map((t, i) => (
                              <Badge key={i} variant="outline" className="text-[10px]">{t}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {uc.knowledge_items && (uc.knowledge_items as string[]).length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase text-muted-foreground mb-1 flex items-center gap-1">
                            <BookOpen className="h-3 w-3" /> Conhecimentos
                          </p>
                          <ul className="text-xs text-muted-foreground space-y-0.5 ml-4 list-disc">
                            {(uc.knowledge_items as string[]).map((k, i) => <li key={i}>{k}</li>)}
                          </ul>
                        </div>
                      )}
                      {uc.skills_items && (uc.skills_items as string[]).length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase text-muted-foreground mb-1 flex items-center gap-1">
                            <Target className="h-3 w-3" /> Habilidades
                          </p>
                          <ul className="text-xs text-muted-foreground space-y-0.5 ml-4 list-disc">
                            {(uc.skills_items as string[]).map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                      )}
                      {uc.attitudes_items && (uc.attitudes_items as string[]).length > 0 && (
                        <div>
                          <p className="text-xs font-semibold uppercase text-muted-foreground mb-1 flex items-center gap-1">
                            <Lightbulb className="h-3 w-3" /> Atitudes
                          </p>
                          <ul className="text-xs text-muted-foreground space-y-0.5 ml-4 list-disc">
                            {(uc.attitudes_items as string[]).map((a, i) => <li key={i}>{a}</li>)}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>
            );
          })}
        </div>
      </div>
    </QueryStateHandler>
  );
}
