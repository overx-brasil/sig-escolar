import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Award, Download } from "lucide-react";
import { toast } from "sonner";
import { getCertificationLevel, generateCertificateNumber } from "@/lib/esgHelpers";
import { ESG_CERTIFICATION_CRITERIA } from "@/lib/esg-certification/ESGRegulation";
import jsPDF from "jspdf";
import { ShieldCheck, Scale, Globe, Target } from "lucide-react";

export default function ESGCertificationTab() {
  const [issuing, setIssuing] = useState<string | null>(null);

  const { data: scores } = useQuery({
    queryKey: ["esg-scores-cert"],
    queryFn: async () => {
      const { data } = await supabase
        .from("esg_scores")
        .select("*, schools:school_id(name, inep_code, city, state)")
        .order("esg_total", { ascending: false });
      return data ?? [];
    },
  });

  const { data: certifications, refetch: refetchCerts } = useQuery({
    queryKey: ["esg-certifications"],
    queryFn: async () => {
      const { data } = await supabase
        .from("esg_certifications")
        .select("*, schools:school_id(name)");
      return data ?? [];
    },
  });

  // Get carbon data for CO₂ totals
  const { data: carbonData } = useQuery({
    queryKey: ["carbon-inventory-cert"],
    queryFn: async () => {
      const { data } = await supabase.from("carbon_inventory").select("*");
      return data ?? [];
    },
  });

  const eligibleSchools = (scores ?? []).filter((s: any) => {
    const level = getCertificationLevel(Number(s.esg_total));
    const alreadyCertified = (certifications ?? []).some(
      (c: any) => c.school_id === s.school_id && c.certification_year === s.year
    );
    return level && !alreadyCertified;
  });

  const handleIssueCertificate = async (score: any) => {
    const level = getCertificationLevel(Number(score.esg_total));
    if (!level) return;
    setIssuing(score.id);
    try {
      const certNumber = generateCertificateNumber(score.year);
      const schoolCarbon = (carbonData ?? []).filter((c: any) => c.school_id === score.school_id);
      const co2Total = schoolCarbon.reduce((s: number, c: any) => s + Number(c.total_co2_saved || 0), 0);
      const treesTotal = schoolCarbon.reduce((s: number, c: any) => s + Number(c.trees_equivalent || 0), 0);

      const { error } = await supabase.from("esg_certifications").insert({
        school_id: score.school_id,
        certification_year: score.year,
        level,
        esg_score_avg: score.esg_total,
        co2_total_saved: co2Total,
        trees_equivalent: treesTotal,
        certificate_number: certNumber,
        qr_code_hash: btoa(certNumber),
        valid_until: `${score.year + 1}-12-31`,
      });
      if (error) throw error;

      // Generate professional PDF
      const doc = new jsPDF();
      const schoolName = score.schools?.name || "Escola";
      const inep = score.schools?.inep_code || "—";
      const city = score.schools?.city || "Santa Quitéria";
      const state = score.schools?.state || "CE";

      // Header gradient
      doc.setFillColor(27, 79, 114);
      doc.rect(0, 0, 210, 50, "F");
      doc.setFillColor(34, 100, 140);
      doc.rect(0, 40, 210, 10, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.text("SELO SigEscolar ESG EDUCACIONAL", 105, 22, { align: "center" });
      doc.setFontSize(14);
      doc.text(`Nivel: ${level}`, 105, 36, { align: "center" });
      doc.setFontSize(9);
      doc.text("Certificacao de Sustentabilidade Escolar", 105, 47, { align: "center" });

      // Body
      doc.setTextColor(30, 30, 30);
      doc.setFontSize(11);
      const bodyY = 65;

      doc.text("Certifica-se que a escola:", 20, bodyY);
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(schoolName, 20, bodyY + 10);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Codigo INEP: ${inep} | ${city}-${state}`, 20, bodyY + 18);

      doc.setFontSize(11);
      doc.text(`Atingiu o nivel ${level} na avaliacao ESG educacional`, 20, bodyY + 30);
      doc.text(`do periodo letivo de ${score.year}.`, 20, bodyY + 37);

      // Scores box
      const boxY = bodyY + 50;
      doc.setFillColor(245, 245, 245);
      doc.rect(20, boxY, 170, 35, "F");
      doc.setDrawColor(200, 200, 200);
      doc.rect(20, boxY, 170, 35, "S");

      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text("Scores ESG", 105, boxY + 8, { align: "center" });
      doc.setFont("helvetica", "normal");

      const eS = Number(score.e_score).toFixed(1);
      const sS = Number(score.s_score).toFixed(1);
      const gS = Number(score.g_score).toFixed(1);
      const tS = Number(score.esg_total).toFixed(1);

      doc.text(`Ambiental (E): ${eS}/100`, 30, boxY + 18);
      doc.text(`Social (S): ${sS}/100`, 30, boxY + 25);
      doc.text(`Governanca (G): ${gS}/100`, 110, boxY + 18);
      doc.setFont("helvetica", "bold");
      doc.text(`TOTAL: ${tS}/100`, 110, boxY + 25);
      doc.setFont("helvetica", "normal");

      // CO₂ info
      const co2Y = boxY + 45;
      doc.setFontSize(10);
      doc.text(`CO2 evitado: ${co2Total.toFixed(1)} kg (equivalente a ${treesTotal.toFixed(1)} arvores preservadas)`, 20, co2Y);

      // Methodology
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text("Metodologia: SigEscolar ESG v1.0 - GHG Protocol Brasil + IPCC AR6 + PBGHGP/MMA", 20, co2Y + 12);

      // Certificate details
      const detY = co2Y + 25;
      doc.setTextColor(30, 30, 30);
      doc.setFontSize(10);
      doc.text(`Certificado No: ${certNumber}`, 20, detY);
      doc.text(`Emitido em: ${new Date().toLocaleDateString("pt-BR")}`, 20, detY + 8);
      doc.text(`Valido ate: 31/12/${score.year + 1}`, 20, detY + 16);

      // QR placeholder
      doc.setFillColor(240, 240, 240);
      doc.rect(150, detY - 5, 40, 40, "F");
      doc.setDrawColor(180, 180, 180);
      doc.rect(150, detY - 5, 40, 40, "S");
      doc.setFontSize(7);
      doc.setTextColor(100, 100, 100);
      doc.text("QR Code", 170, detY + 15, { align: "center" });
      doc.text("Verificacao", 170, detY + 20, { align: "center" });

      // Footer
      doc.setFillColor(27, 79, 114);
      doc.rect(0, 275, 210, 22, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.text("Verifique este certificado em: /validar-selo", 105, 283, { align: "center" });
      doc.text("SigEscolar - Sistema Integrado de Gestao Escolar", 105, 289, { align: "center" });

      doc.save(`selo_esg_${schoolName.replace(/\s/g, "_")}.pdf`);

      toast.success(`Selo ${level} emitido com sucesso!`);
      refetchCerts();
    } catch (err: any) {
      toast.error("Erro ao emitir selo: " + err.message);
    } finally {
      setIssuing(null);
    }
  };

  const levelColors: Record<string, string> = {
    Bronze: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
    Prata: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
    Ouro: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    Diamante: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  };

  return (
    <div className="space-y-10">
      <Card className="border-none bg-white/70 backdrop-blur-md rounded-[2.5rem] shadow-premium">
        <CardHeader className="px-8 pt-8 pb-4 border-b border-primary/5">
          <CardTitle className="text-xl font-black flex items-center gap-3 uppercase tracking-tighter text-slate-950">
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
            Regulamento do Selo ESG (Base ABNT PR2060)
          </CardTitle>
          <p className="text-[11px] text-muted-foreground font-bold italic leading-relaxed max-w-4xl mt-2">
            A certificação ESG do SigEscolar obedece a critérios técnicos rigorosos, classificados em níveis evolutivos.
            Escolas atingem faixas de pontuação e devem cumprir os pré-requisitos listados abaixo para ascender de nível.
          </p>
        </CardHeader>
        <CardContent className="p-8 pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {["Bronze", "Prata", "Ouro", "Diamante"].map((level) => (
              <div key={level} className="p-5 rounded-[1.5rem] bg-slate-50 border border-primary/5">
                <Badge className={`${levelColors[level]} border-none mb-4 text-[9px] font-black uppercase tracking-widest px-3 py-1`}>
                  Nível {level}
                </Badge>
                <div className="space-y-3">
                  {ESG_CERTIFICATION_CRITERIA.filter(c => c.requiredForLevel === level).map(c => (
                    <div key={c.id} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-slate-800 uppercase tracking-tight">{c.name}</span>
                        <span className="text-[8px] font-bold text-slate-400">+{c.points} pts</span>
                      </div>
                      <p className="text-[9px] text-slate-500 font-medium leading-tight">{c.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-none bg-white/70 backdrop-blur-md rounded-[2.5rem] shadow-premium">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-600" />
            Escolas Elegíveis para Certificação
          </CardTitle>
          <p className="text-xs text-muted-foreground">Score mínimo: 40 pontos. O selo é válido por 1 ano e verificável publicamente.</p>
        </CardHeader>
        <CardContent>
          {eligibleSchools.length > 0 ? (
            <div className="space-y-3">
              {eligibleSchools.map((s: any) => {
                const level = getCertificationLevel(Number(s.esg_total))!;
                return (
                  <div key={s.id} className="flex items-center justify-between p-3 rounded-lg border">
                    <div>
                      <p className="font-medium text-sm">{s.schools?.name || "Escola"}</p>
                      <p className="text-xs text-muted-foreground">
                        Score: {Number(s.esg_total).toFixed(1)} | E:{Number(s.e_score).toFixed(0)} S:{Number(s.s_score).toFixed(0)} G:{Number(s.g_score).toFixed(0)} — Nível: {level}
                      </p>
                    </div>
                    <Button size="sm" onClick={() => handleIssueCertificate(s)} disabled={issuing === s.id}>
                      <Download className="h-4 w-4 mr-1" />
                      Emitir Selo {level}
                    </Button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhuma escola elegível. Execute "Calcular ESG" primeiro ou aguarde score ≥ 40.
            </p>
          )}
        </CardContent>
      </Card>

      {(certifications ?? []).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Certificações Emitidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {(certifications ?? []).map((c: any) => (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div>
                    <p className="font-medium text-sm">{c.schools?.name || "Escola"}</p>
                    <p className="text-xs text-muted-foreground">{c.certificate_number} | Válido até {c.valid_until}</p>
                  </div>
                  <Badge className={levelColors[c.level] || ""}>{c.level}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
