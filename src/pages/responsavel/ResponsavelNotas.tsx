import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Download } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import { drawRadarChart } from "@/lib/pdfReportGenerator";
import { PageTransition } from "@/components/ui/page-transition";

function notaColor(nota: number) {
  if (nota >= 7) return "bg-success text-success-foreground";
  if (nota >= 5) return "bg-warning text-warning-foreground";
  return "bg-destructive text-destructive-foreground";
}

export default function ResponsavelNotas() {
  const { session } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["parent-student-data", "self", null],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("get-parent-student-data", { body: {} });
      if (error) return null;
      return data;
    },
    enabled: !!session,
  });

  const student = data?.student;
  const grades = data?.grades || [];
  const attendance = data?.attendance;

  const handleDownloadBoletim = () => {
    if (!student || grades.length === 0) return;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pw = doc.internal.pageSize.getWidth();
    let y = 20;

    doc.setFillColor(27, 79, 114);
    doc.rect(0, 0, pw, 35, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Boletim Escolar", pw / 2, 15, { align: "center" });
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`${student.schoolName} — ${new Date().getFullYear()}`, pw / 2, 23, { align: "center" });
    doc.text(`${student.full_name} • ${student.className}`, pw / 2, 30, { align: "center" });
    doc.setTextColor(0, 0, 0);
    y = 45;

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Desempenho por Disciplina", 14, y);
    y += 8;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    for (const g of grades) {
      const barW = 80;
      const barH = 6;
      const barX = 70;
      const pct = Math.min(g.grade / 10, 1);
      doc.text(g.name, 14, y + 4);
      doc.setFillColor(230, 230, 230);
      doc.rect(barX, y, barW, barH, "F");
      const color = g.grade >= 7 ? [29, 185, 84] : g.grade >= 5 ? [201, 149, 43] : [231, 76, 60];
      doc.setFillColor(color[0], color[1], color[2]);
      doc.rect(barX, y, barW * pct, barH, "F");
      doc.setFont("helvetica", "bold");
      doc.text(g.grade.toFixed(1), barX + barW + 4, y + 4.5);
      doc.setFont("helvetica", "normal");
      y += 10;
    }
    y += 5;

    if (grades.length >= 3) {
      const radarAxes = grades.map((g) => ({ label: g.name, value: g.grade, max: 10 }));
      y = drawRadarChart(doc, radarAxes, pw / 2, y + 25, 25, "Visão Geral", "#1B4F72");
      y += 5;
    }

    if (attendance) {
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Frequência", 14, y);
      y += 7;
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(`Frequência total: ${attendance.frequency}%`, 14, y);
      y += 6;
      doc.text(`Faltas no mês atual: ${attendance.monthAbsences}`, 14, y);
    }

    const now = new Date().toLocaleDateString("pt-BR");
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`Gerado em ${now} — SigEscolar`, pw / 2, doc.internal.pageSize.getHeight() - 8, { align: "center" });
    doc.save(`boletim-${student.full_name.replace(/\s+/g, "-").toLowerCase()}.pdf`);
    toast.success("Boletim PDF gerado com sucesso!");
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-4 max-w-lg mx-auto">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <PageTransition>
    <div className="p-4 space-y-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Notas</h2>
        {grades.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleDownloadBoletim} className="gap-1">
            <Download className="h-4 w-4" /> Boletim PDF
          </Button>
        )}
      </div>

      {grades.length > 0 ? (
        <div className="space-y-3">
          {grades.map((g) => (
            <Card key={g.name}>
              <CardContent className="pt-4 flex items-center justify-between">
                <span className="text-sm font-medium">{g.name}</span>
                <div className="flex items-center gap-2">
                  <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn("h-full rounded-full", g.grade >= 7 ? "bg-success" : g.grade >= 5 ? "bg-warning" : "bg-destructive")}
                      style={{ width: `${Math.min(g.grade / 10, 1) * 100}%` }}
                    />
                  </div>
                  <Badge className={cn("text-sm min-w-[40px] justify-center", notaColor(g.grade))}>
                    {g.grade.toFixed(1)}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            <p>Nenhuma nota lançada ainda.</p>
          </CardContent>
        </Card>
      )}
    </div>
    </PageTransition>
  );
}
