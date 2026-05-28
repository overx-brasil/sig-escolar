import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { FileText, Target, School, TrendingUp, AlertTriangle, CheckCircle2, ClipboardList, BookOpen } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";

interface CiebSkill {
  code: string;
  axis_code: string;
  concept_code: string;
  education_stage: string;
  grade: string;
  skill_description: string;
}

interface Props {
  skills: CiebSkill[];
  axes: { code: string; name: string }[];
  concepts: { code: string; name: string; axis_code: string }[];
}

const AXIS_LABELS: Record<string, string> = {
  CD: "Cultura Digital",
  TD: "Tecnologia Digital",
  PC: "Pensamento Computacional",
};

const STAGE_ORDER = ["Educação Infantil", "Ensino Fundamental I", "Ensino Fundamental II"];

export default function CurriculoImplementacaoTab({ skills, axes, concepts }: Props) {
  // Lesson plans with school info
  const { data: plans = [] } = useQuery({
    queryKey: ["lesson-plans-cieb-schools"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lesson_plans")
        .select("cieb_skill_codes, school_id, schools(name)")
        .not("cieb_skill_codes", "is", null);
      if (error) throw error;
      return data || [];
    },
  });

  // Per-school coverage
  const schoolCoverage = useMemo(() => {
    const schoolMap = new Map<string, { name: string; codes: Set<string> }>();
    plans.forEach((p: any) => {
      const sid = p.school_id;
      const name = p.schools?.name || "Sem escola";
      if (!schoolMap.has(sid)) schoolMap.set(sid, { name, codes: new Set() });
      (p.cieb_skill_codes || []).forEach((c: string) => schoolMap.get(sid)!.codes.add(c));
    });

    return Array.from(schoolMap.entries())
      .map(([id, { name, codes }]) => ({
        id,
        name: name.length > 25 ? name.substring(0, 25) + "…" : name,
        fullName: name,
        worked: codes.size,
        pct: skills.length ? Math.round((codes.size / skills.length) * 100) : 0,
        codes,
      }))
      .sort((a, b) => b.pct - a.pct);
  }, [plans, skills]);

  // Global worked codes
  const allWorkedCodes = useMemo(() => {
    const set = new Set<string>();
    plans.forEach((p: any) => (p.cieb_skill_codes || []).forEach((c: string) => set.add(c)));
    return set;
  }, [plans]);

  // Gap analysis: skills NOT worked by any school
  const gapSkills = useMemo(() => {
    return skills.filter(s => !allWorkedCodes.has(s.code));
  }, [skills, allWorkedCodes]);

  // Gap by axis
  const gapByAxis = useMemo(() => {
    return ["CD", "TD", "PC"].map(axis => {
      const total = skills.filter(s => s.axis_code === axis).length;
      const gaps = gapSkills.filter(s => s.axis_code === axis).length;
      return {
        axis,
        name: AXIS_LABELS[axis] || axis,
        total,
        gaps,
        worked: total - gaps,
        pct: total ? Math.round(((total - gaps) / total) * 100) : 0,
      };
    });
  }, [skills, gapSkills]);

  // Gap by stage
  const gapByStage = useMemo(() => {
    return STAGE_ORDER.map(stage => {
      const total = skills.filter(s => s.education_stage === stage).length;
      const gaps = gapSkills.filter(s => s.education_stage === stage).length;
      return {
        stage,
        name: stage.replace("Ensino ", "EF ").replace("Educação ", "Ed. "),
        total,
        gaps,
        worked: total - gaps,
        pct: total ? Math.round(((total - gaps) / total) * 100) : 0,
      };
    });
  }, [skills, gapSkills]);

  // Radar data for coverage by concept
  const radarData = useMemo(() => {
    return concepts.slice(0, 10).map(c => {
      const total = skills.filter(s => s.concept_code === c.code).length;
      const worked = skills.filter(s => s.concept_code === c.code && allWorkedCodes.has(s.code)).length;
      return {
        concept: c.name.length > 15 ? c.name.substring(0, 15) + "…" : c.name,
        cobertura: total ? Math.round((worked / total) * 100) : 0,
        fullMark: 100,
      };
    });
  }, [concepts, skills, allWorkedCodes]);

  // Priority list: concepts with lowest coverage
  const priorityConcepts = useMemo(() => {
    return concepts.map(c => {
      const total = skills.filter(s => s.concept_code === c.code).length;
      const worked = skills.filter(s => s.concept_code === c.code && allWorkedCodes.has(s.code)).length;
      return { code: c.code, name: c.name, axis: c.axis_code, total, worked, gaps: total - worked, pct: total ? Math.round((worked / total) * 100) : 0 };
    }).sort((a, b) => a.pct - b.pct);
  }, [concepts, skills, allWorkedCodes]);

  const globalPct = skills.length ? Math.round((allWorkedCodes.size / skills.length) * 100) : 0;
  const vaarCompliant = globalPct >= 30;

  // PDF Report
  const generateVAARReport = () => {
    const doc = new jsPDF();
    const pw = doc.internal.pageSize.getWidth();

    // Header
    doc.setFillColor(27, 79, 114);
    doc.rect(0, 0, pw, 30, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text("Relatório de Implementação — Currículo de Computação (CIEB)", 14, 15);
    doc.setFontSize(9);
    doc.text(`Condicionalidade V do VAAR/FUNDEB | Gerado em ${format(new Date(), "dd/MM/yyyy HH:mm")}`, 14, 24);

    // Summary
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.text("Resumo Geral", 14, 40);

    autoTable(doc, {
      startY: 44,
      head: [["Indicador", "Valor"]],
      body: [
        ["Total de habilidades no currículo", String(skills.length)],
        ["Habilidades trabalhadas", String(allWorkedCodes.size)],
        ["Habilidades pendentes", String(gapSkills.length)],
        ["Cobertura geral", `${globalPct}%`],
        ["Status VAAR", vaarCompliant ? "Conforme" : "Ação necessária"],
        ["Escolas com registros", String(schoolCoverage.length)],
      ],
      theme: "grid",
      headStyles: { fillColor: [27, 79, 114] },
    });

    // By Axis
    const y1 = (doc as any).lastAutoTable?.finalY || 100;
    doc.setFontSize(12);
    doc.text("Cobertura por Eixo", 14, y1 + 10);

    autoTable(doc, {
      startY: y1 + 14,
      head: [["Eixo", "Total", "Trabalhadas", "Pendentes", "Cobertura"]],
      body: gapByAxis.map(a => [a.name, String(a.total), String(a.worked), String(a.gaps), `${a.pct}%`]),
      theme: "grid",
      headStyles: { fillColor: [27, 79, 114] },
    });

    // By Stage
    const y2 = (doc as any).lastAutoTable?.finalY || 150;
    doc.text("Cobertura por Etapa", 14, y2 + 10);

    autoTable(doc, {
      startY: y2 + 14,
      head: [["Etapa", "Total", "Trabalhadas", "Pendentes", "Cobertura"]],
      body: gapByStage.map(s => [s.stage, String(s.total), String(s.worked), String(s.gaps), `${s.pct}%`]),
      theme: "grid",
      headStyles: { fillColor: [27, 79, 114] },
    });

    // Per School
    const y3 = (doc as any).lastAutoTable?.finalY || 200;
    if (y3 > 230) doc.addPage();
    const sy = y3 > 230 ? 20 : y3 + 10;
    doc.text("Cobertura por Escola", 14, sy);

    autoTable(doc, {
      startY: sy + 4,
      head: [["Escola", "Habilidades Trabalhadas", "Cobertura"]],
      body: schoolCoverage.map(s => [s.fullName, `${s.worked} / ${skills.length}`, `${s.pct}%`]),
      theme: "grid",
      headStyles: { fillColor: [27, 79, 114] },
      bodyStyles: { fontSize: 9 },
    });

    // Priority concepts
    const y4 = (doc as any).lastAutoTable?.finalY || 250;
    if (y4 > 240) doc.addPage();
    const py = y4 > 240 ? 20 : y4 + 10;
    doc.text("Conceitos Prioritários (menor cobertura)", 14, py);

    autoTable(doc, {
      startY: py + 4,
      head: [["Conceito", "Eixo", "Trabalhadas", "Pendentes", "Cobertura"]],
      body: priorityConcepts.slice(0, 10).map(c => [c.name, AXIS_LABELS[c.axis] || c.axis, String(c.worked), String(c.gaps), `${c.pct}%`]),
      theme: "grid",
      headStyles: { fillColor: [27, 79, 114] },
      bodyStyles: { fontSize: 9 },
    });

    // Footer
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(`Página ${i}/${pageCount} — SigEscolar — Confidencial (LGPD)`, 14, doc.internal.pageSize.getHeight() - 8);
    }

    doc.save(`relatorio-vaar-computacao-${format(new Date(), "yyyy-MM-dd")}.pdf`);
  };

  return (
    <div className="space-y-4">
      {/* VAAR Status Banner */}
      <Card className={vaarCompliant ? "border-green-100 bg-green-50/80 backdrop-blur-xl rounded-[2rem] shadow-sm" : "border-amber-100 bg-amber-50/80 backdrop-blur-xl rounded-[2rem] shadow-sm"}>
        <CardContent className="py-3 flex items-center gap-3">
          {vaarCompliant ? (
            <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
          )}
          <div>
            <p className="text-sm font-medium">
              {vaarCompliant
                ? "Rede em conformidade com a Condicionalidade V do VAAR"
                : "Ação necessária — cobertura abaixo do esperado para a Condicionalidade V"}
            </p>
            <p className="text-xs text-muted-foreground">
              {allWorkedCodes.size} de {skills.length} habilidades trabalhadas ({globalPct}%) — 
              Resolução CNE 1/2022 exige currículo de computação alinhado à BNCC.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="Cobertura Geral" value={`${globalPct}%`} iconComponent={Target} />
        <MetricCard title="Habilidades Pendentes" value={String(gapSkills.length)} iconComponent={ClipboardList}
          borderColor={gapSkills.length > 50 ? "border-l-destructive" : undefined}
          valueColor={gapSkills.length > 50 ? "text-destructive" : undefined} />
        <MetricCard title="Escolas com Planos" value={String(schoolCoverage.length)} iconComponent={School} />
        <MetricCard title="Conceitos Cobertos" value={`${priorityConcepts.filter(c => c.pct > 0).length}/${concepts.length}`} iconComponent={BookOpen} />
      </div>

      {/* Charts Row */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Coverage by Axis */}
      <Card className="bg-white/60 backdrop-blur-xl rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden">
          <CardHeader><CardTitle className="text-sm flex items-center gap-1"><Target className="h-4 w-4" />Cobertura por Eixo</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={gapByAxis}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Bar dataKey="pct" name="Cobertura %" radius={[4, 4, 0, 0]}>
                  {gapByAxis.map((a, i) => (
                    <Cell key={i} fill={a.axis === "CD" ? "hsl(280, 45%, 40%)" : a.axis === "TD" ? "hsl(210, 60%, 45%)" : "hsl(145, 55%, 35%)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Radar by Concept */}
      <Card className="bg-white/60 backdrop-blur-xl rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden">
          <CardHeader><CardTitle className="text-sm flex items-center gap-1"><TrendingUp className="h-4 w-4" />Cobertura por Conceito</CardTitle></CardHeader>
          <CardContent>
            {radarData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="concept" tick={{ fontSize: 9 }} />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9 }} />
                  <Radar name="Cobertura %" dataKey="cobertura" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
                  <Tooltip formatter={(v: number) => `${v}%`} />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-muted-foreground py-8">Sem dados</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Coverage by Stage */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Cobertura por Etapa de Ensino</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {gapByStage.map(s => (
            <div key={s.stage} className="flex items-center gap-3">
              <span className="text-sm w-48 shrink-0">{s.stage}</span>
              <Progress value={s.pct} className="flex-1 h-3" />
              <span className="text-sm font-medium w-16 text-right">{s.pct}%</span>
              <span className="text-xs text-muted-foreground w-20 text-right">{s.worked}/{s.total}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Per School Table */}
      {schoolCoverage.length > 0 && (
      <Card className="bg-white/60 backdrop-blur-xl rounded-[2.5rem] border-primary/5 shadow-premium overflow-hidden">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-1">
              <School className="h-4 w-4" />Cobertura por Escola
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Escola</TableHead>
                  <TableHead className="text-center">Habilidades</TableHead>
                  <TableHead className="w-48">Progresso</TableHead>
                  <TableHead className="text-right">Cobertura</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schoolCoverage.map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.fullName}</TableCell>
                    <TableCell className="text-center">{s.worked} / {skills.length}</TableCell>
                    <TableCell><Progress value={s.pct} className="h-2" /></TableCell>
                    <TableCell className="text-right">
                      <Badge variant={s.pct >= 50 ? "default" : s.pct >= 20 ? "secondary" : "destructive"}>
                        {s.pct}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Priority Concepts */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-1">
            <AlertTriangle className="h-4 w-4 text-amber-600" />Conceitos Prioritários (menor cobertura)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Conceito</TableHead>
                <TableHead>Eixo</TableHead>
                <TableHead className="text-center">Trabalhadas</TableHead>
                <TableHead className="text-center">Pendentes</TableHead>
                <TableHead className="text-right">Cobertura</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {priorityConcepts.slice(0, 10).map(c => (
                <TableRow key={c.code}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{AXIS_LABELS[c.axis] || c.axis}</Badge>
                  </TableCell>
                  <TableCell className="text-center">{c.worked}</TableCell>
                  <TableCell className="text-center font-medium text-destructive">{c.gaps}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={c.pct >= 50 ? "default" : c.pct > 0 ? "secondary" : "destructive"}>
                      {c.pct}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Export */}
      <Button onClick={generateVAARReport}>
        <FileText className="h-4 w-4 mr-1" />Relatório VAAR Completo (PDF)
      </Button>
    </div>
  );
}
