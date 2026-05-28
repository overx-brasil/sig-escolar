import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FileDown, Award } from "lucide-react";
import {
  buildReport, finalizeReport, addSection, addTable, addText,
  drawPieChart, drawHorizontalBarChart, addSummaryCards, checkPageBreak,
  drawProgressBars, COLORS,
} from "@/lib/pdfReportGenerator";
import { VAAR_DETAILS, STATUS_MAP } from "./VaarSection";
import type { VaarConditionality } from "./VaarSection";

interface FederalProgram {
  id: string;
  program_name: string;
  program_code: string | null;
  category: string;
  is_eligible: boolean | null;
  has_joined: boolean | null;
  estimated_value: number | null;
  deadline: string | null;
  status: string | null;
  notes: string | null;
  school_year: number | null;
}

export default function ReportsSection() {
  const [generating, setGenerating] = useState(false);
  const [generatingVaar, setGeneratingVaar] = useState(false);

  const { data: programs = [] } = useQuery({
    queryKey: ["federal-programs"],
    queryFn: async () => {
      const { data } = await supabase.from("federal_programs_tracking").select("*").order("category");
      return (data || []) as FederalProgram[];
    },
  });

  const { data: vaarData = [] } = useQuery({
    queryKey: ["vaar-conditionalities"],
    queryFn: async () => {
      const { data } = await supabase.from("vaar_conditionalities").select("*").eq("school_year", 2026).order("conditionality_number");
      return (data || []) as VaarConditionality[];
    },
  });

  const { data: config } = useQuery({
    queryKey: ["mec-config"],
    queryFn: async () => {
      const { data } = await supabase.from("mec_integration_config").select("*").limit(1).maybeSingle();
      return data;
    },
  });

  const handleGeneratePdf = () => {
    setGenerating(true);
    try {
      const municipio = config?.municipality_name || "Município";
      const { doc, y: startY, pageWidth, margin } = buildReport({
        title: "Relatório de Captação de Recursos Federais",
        subtitle: `Rede Municipal de Educação de ${municipio}`,
        filename: `captacao-recursos-${municipio}.pdf`,
        municipio,
      });

      let y = startY;

      const recebendo = programs.filter(p => p.has_joined);
      const elegiveis = programs.filter(p => p.is_eligible && !p.has_joined);
      const totalRecebendo = recebendo.reduce((s, p) => s + (p.estimated_value || 0), 0);
      const totalPotencial = programs.filter(p => p.is_eligible).reduce((s, p) => s + (p.estimated_value || 0), 0);
      const gap = totalPotencial - totalRecebendo;

      y = addSummaryCards(doc, [
        { label: "Programas", value: programs.length },
        { label: "Recebendo", value: recebendo.length },
        { label: "Elegíveis", value: elegiveis.length },
        { label: "Gap (R$)", value: gap > 0 ? `${(gap / 1000).toFixed(0)}k` : "0", highlight: gap > 0 },
      ], margin, y, pageWidth - margin * 2);

      y += 4;

      y = addSection(doc, "Condicionalidades VAAR", y, margin);
      const cumpridas = vaarData.filter(v => v.status === "cumprida").length;
      y = addText(doc, `Status: ${cumpridas} de 5 condicionalidades cumpridas (${Math.round((cumpridas / 5) * 100)}%). O VAAR distribui R$ 6,96 bilhões em 2026 proporcionalmente ao cumprimento.`, y, margin);

      const vaarRows = VAAR_DETAILS.map((d) => {
        const cond = vaarData.find(v => v.conditionality_number === d.number);
        const st = cond?.status || "nao_cumprida";
        return [String(d.number), d.title, STATUS_MAP[st].label, cond?.evidence_notes || "—"];
      });
      y = addTable(doc, y, ["Nº", "Condicionalidade", "Status", "Evidências"], vaarRows, margin);

      y = checkPageBreak(doc, y, 60, { title: "Captação de Recursos", filename: "" });
      y = drawPieChart(doc, [
        { label: "Cumpridas", value: cumpridas, color: "#1DB954" },
        { label: "Em andamento", value: vaarData.filter(v => v.status === "em_andamento").length, color: "#C9952B" },
        { label: "Não cumpridas", value: 5 - cumpridas - vaarData.filter(v => v.status === "em_andamento").length, color: "#E74C3C" },
      ], pageWidth / 2, y + 20, 18, "Progresso VAAR");

      y += 10;

      y = checkPageBreak(doc, y, 40, { title: "Captação de Recursos", filename: "" });
      y = addSection(doc, "Monitor de Programas Federais", y, margin);

      const progRows = programs.map(p => [
        p.program_name, p.category, p.is_eligible ? "Sim" : "Não", p.has_joined ? "Sim" : "—",
        p.estimated_value ? `R$ ${p.estimated_value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "—",
        p.status || "verificar",
      ]);
      y = addTable(doc, y, ["Programa", "Categoria", "Elegível", "Aderiu", "Valor Est.", "Status"], progRows, margin);

      y = checkPageBreak(doc, y, 60, { title: "Captação de Recursos", filename: "" });
      const categories = [...new Set(programs.map(p => p.category))];
      const barData = categories.map(cat => ({
        label: cat,
        value: programs.filter(p => p.category === cat && p.is_eligible).reduce((s, p) => s + (p.estimated_value || 0), 0),
      }));
      y = drawHorizontalBarChart(doc, barData, margin, y, pageWidth - margin * 2, "Valor Potencial por Categoria");

      y = checkPageBreak(doc, y, 40, { title: "Captação de Recursos", filename: "" });
      y = addSection(doc, "Recomendações Prioritárias", y, margin);
      const recs = [
        cumpridas < 5 ? `Cumprir as ${5 - cumpridas} condicionalidades VAAR pendentes para maximizar repasse FUNDEB.` : null,
        elegiveis.length > 0 ? `Aderir a ${elegiveis.length} programa(s) elegível(is): ${elegiveis.map(p => p.program_name).join(", ")}.` : null,
        "Manter cadastro de alunos PcD atualizado para garantir fator 1,40 do FUNDEB.",
        "Registrar dupla matrícula AEE para alunos elegíveis (bônus adicional).",
        "Verificar marcação de tempo integral (≥7h) para fator 1,55.",
      ].filter(Boolean);
      recs.forEach((rec, i) => { y = addText(doc, `${i + 1}. ${rec}`, y, margin, 9); });

      finalizeReport(doc, `captacao-recursos-${municipio}.pdf`);
      toast.success("Relatório PDF gerado com sucesso!");
    } catch (err: any) {
      toast.error("Erro ao gerar PDF: " + err.message);
    }
    setGenerating(false);
  };

  const handleGenerateVaarPdf = async () => {
    setGeneratingVaar(true);
    try {
      const municipio = config?.municipality_name || "Município";

      const { data: checklistData } = await supabase
        .from("vaar_action_checklist")
        .select("*")
        .eq("school_year", 2026)
        .order("conditionality_number");
      const checklist = checklistData || [];

      const reportConfig = {
        title: "Relatório de Condicionalidades VAAR 2026",
        subtitle: `Rede Municipal de Educação de ${municipio}`,
        filename: `relatorio-vaar-${municipio}-2026.pdf`,
        municipio,
      };
      const { doc, y: startY, pageWidth, margin } = buildReport(reportConfig);
      let y = startY;

      const cumpridas = vaarData.filter(v => v.status === "cumprida").length;
      const emAndamento = vaarData.filter(v => v.status === "em_andamento").length;
      const naoCumpridas = 5 - cumpridas - emAndamento;
      const avgProgress = vaarData.length > 0
        ? Math.round(vaarData.reduce((s, v) => s + (v.ai_progress_percent || 0), 0) / Math.max(vaarData.length, 1))
        : 0;

      y = addSummaryCards(doc, [
        { label: "Cumpridas", value: cumpridas },
        { label: "Em Andamento", value: emAndamento },
        { label: "Não Cumpridas", value: naoCumpridas, highlight: naoCumpridas > 0 },
        { label: "Progresso IA", value: `${avgProgress}%` },
      ], margin, y, pageWidth - margin * 2);

      y += 2;

      y = checkPageBreak(doc, y, 55, reportConfig);
      y = drawPieChart(doc, [
        { label: "Cumpridas", value: cumpridas, color: "#1DB954" },
        { label: "Em Andamento", value: emAndamento, color: "#C9952B" },
        { label: "Não Cumpridas", value: naoCumpridas, color: "#E74C3C" },
      ], pageWidth / 2, y + 20, 18, "Distribuição de Status VAAR");

      y += 10;

      y = checkPageBreak(doc, y, 50, reportConfig);
      y = drawProgressBars(doc, VAAR_DETAILS.map(d => {
        const cond = vaarData.find(v => v.conditionality_number === d.number);
        return {
          label: `C${d.number}: ${d.title.substring(0, 30)}`,
          value: cond?.ai_progress_percent || 0,
          max: 100,
        };
      }), margin, y, pageWidth - margin * 2, "Progresso por Condicionalidade (IA)");

      y += 4;

      for (const detail of VAAR_DETAILS) {
        y = checkPageBreak(doc, y, 60, reportConfig);
        y = addSection(doc, `Condicionalidade ${detail.number} — ${detail.title}`, y, margin);

        y = addText(doc, detail.description, y, margin, 8);
        y = addText(doc, `Requisito: ${detail.requirement}`, y, margin, 8);

        const cond = vaarData.find(v => v.conditionality_number === detail.number);
        const st = cond?.status || "nao_cumprida";
        const progress = cond?.ai_progress_percent || 0;
        const analyzedAt = cond?.ai_analyzed_at
          ? new Date(cond.ai_analyzed_at).toLocaleDateString("pt-BR")
          : "—";

        y = addText(doc, `Status: ${STATUS_MAP[st]?.label || st} | Progresso IA: ${progress}% | Analisado em: ${analyzedAt}`, y, margin, 9);

        const barWidth = pageWidth - margin * 2 - 30;
        doc.setFillColor(230, 230, 230);
        doc.roundedRect(margin, y, barWidth, 4, 1, 1, "F");
        const fillColor = progress >= 80 ? COLORS.green : progress >= 50 ? COLORS.gold : COLORS.red;
        doc.setFillColor(...fillColor);
        const fillW = (progress / 100) * barWidth;
        if (fillW > 0) doc.roundedRect(margin, y, fillW, 4, 1, 1, "F");
        doc.setFontSize(7);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(40, 40, 40);
        doc.text(`${progress}%`, margin + barWidth + 2, y + 3);
        y += 7;

        if (cond?.ai_justification) {
          y = checkPageBreak(doc, y, 20, reportConfig);
          doc.setFontSize(8);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(...COLORS.primary);
          doc.text("Justificativa da IA:", margin, y);
          doc.setTextColor(0, 0, 0);
          y += 4;
          y = addText(doc, cond.ai_justification, y, margin, 8);
        }

        if (cond?.evidence_notes) {
          y = checkPageBreak(doc, y, 15, reportConfig);
          doc.setFontSize(8);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(...COLORS.primary);
          doc.text("Evidências registradas:", margin, y);
          doc.setTextColor(0, 0, 0);
          y += 4;
          y = addText(doc, cond.evidence_notes, y, margin, 8);
        }

        const condChecklist = checklist.filter(c => c.conditionality_number === detail.number);
        if (condChecklist.length > 0) {
          y = checkPageBreak(doc, y, 20, reportConfig);
          const clRows = condChecklist.map(c => [
            c.action_label,
            c.completed ? "Sim" : "Não",
            c.completed_at ? new Date(c.completed_at).toLocaleDateString("pt-BR") : "—",
          ]);
          y = addTable(doc, y, ["Ação", "Concluída", "Data"], clRows, margin);
        }

        y += 2;
      }

      y = checkPageBreak(doc, y, 40, reportConfig);
      y = addSection(doc, "Recomendações Prioritárias", y, margin);

      const pendentes = VAAR_DETAILS.filter(d => {
        const cond = vaarData.find(v => v.conditionality_number === d.number);
        return !cond || cond.status !== "cumprida";
      });

      const recommendations = [
        pendentes.length > 0
          ? `Priorizar ${pendentes.length} condicionalidade(s) pendente(s): ${pendentes.map(p => `C${p.number}`).join(", ")}.`
          : "Todas as condicionalidades estão cumpridas — manter evidências atualizadas.",
        "Registrar todas as ações no checklist do sistema para gerar evidências auditáveis.",
        "Solicitar análise da IA periodicamente para atualizar o progresso.",
        "Manter documentos comprobatórios no SIMEC e no portal de transparência.",
        avgProgress < 70 ? "Atenção: progresso médio abaixo de 70% — risco de perda do VAAR." : null,
      ].filter(Boolean) as string[];

      recommendations.forEach((rec, i) => {
        y = addText(doc, `${i + 1}. ${rec}`, y, margin, 9);
      });

      finalizeReport(doc, reportConfig.filename);
      toast.success("Relatório VAAR gerado com sucesso!");
    } catch (err: any) {
      toast.error("Erro ao gerar PDF VAAR: " + err.message);
    }
    setGeneratingVaar(false);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Relatório Consolidado de Captação</CardTitle>
          <CardDescription>Gera um PDF profissional com o panorama completo de recursos federais: FUNDEB, VAAR, programas elegíveis, gap financeiro e recomendações.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleGeneratePdf} disabled={generating} className="gap-2">
            <FileDown className="h-4 w-4" />
            {generating ? "Gerando..." : "Gerar Relatório de Captação (PDF)"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-600" />
            <div>
              <CardTitle className="text-base">Relatório Completo VAAR</CardTitle>
              <CardDescription>PDF detalhado com status das 5 condicionalidades, progresso IA, justificativas, evidências e checklist de ações.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Button onClick={handleGenerateVaarPdf} disabled={generatingVaar} variant="outline" className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50">
            <FileDown className="h-4 w-4" />
            {generatingVaar ? "Gerando..." : "Gerar Relatório VAAR (PDF)"}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-primary/20">
        <CardContent className="pt-6 text-sm text-muted-foreground space-y-2">
          <p><strong>💡 Dica:</strong> Este relatório é a principal ferramenta para demonstrar ao prefeito e ao conselho municipal o potencial de receita da educação.</p>
          <p>Apresente-o com os dados de gap financeiro para justificar investimentos em tecnologia e gestão escolar.</p>
        </CardContent>
      </Card>
    </div>
  );
}
