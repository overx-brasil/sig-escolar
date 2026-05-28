import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Dices, Download, Loader2, ShieldCheck, Calculator, Trophy } from "lucide-react";
import { haversineKm } from "@/lib/haversine";

import LotterySorteioPainel from "./LotterySorteioPainel";
import { exportToCsv } from "@/lib/exportCsv";

interface LotteryExecutionTabProps {
  configId?: string;
}

export default function LotteryExecutionTab({ configId }: LotteryExecutionTabProps) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0); // 0=idle, 1=guaranteed, 2=scoring, 3=lottery
  const [processing, setProcessing] = useState(false);
  const [lotteryRunning, setLotteryRunning] = useState(false);

  const { data: config } = useQuery({
    queryKey: ["lottery-config", configId],
    enabled: !!configId,
    queryFn: async () => {
      const { data } = await supabase.from("enrollment_lottery_configs").select("*").eq("id", configId!).maybeSingle();
      return data;
    },
  });

  const { data: entries } = useQuery({
    queryKey: ["lottery-entries", configId],
    enabled: !!configId,
    queryFn: async () => {
      const { data } = await supabase.from("enrollment_lottery_entries").select("*").eq("lottery_config_id", configId!);
      return data || [];
    },
  });

  const { data: schools } = useQuery({
    queryKey: ["schools-with-coords"],
    queryFn: async () => {
      const { data } = await supabase.from("schools").select("id, name, latitude, longitude");
      return data || [];
    },
  });

  const { data: vacancyInfo } = useQuery({
    queryKey: ["vacancy-by-class"],
    queryFn: async () => {
      const { data: classes } = await supabase.from("classes").select("id, school_id, grade, shift, max_students").eq("is_active", true);
      const { data: enrollments } = await supabase.from("enrollments").select("class_id").eq("status", "Matriculado");
      const countMap: Record<string, number> = {};
      enrollments?.forEach(e => { countMap[e.class_id] = (countMap[e.class_id] || 0) + 1; });
      // Build school → grade → available map
      const vacMap: Record<string, Record<string, number>> = {};
      classes?.forEach(c => {
        if (!vacMap[c.school_id]) vacMap[c.school_id] = {};
        const avail = (c.max_students || 30) - (countMap[c.id] || 0);
        vacMap[c.school_id][c.grade] = (vacMap[c.school_id][c.grade] || 0) + Math.max(0, avail);
      });
      return vacMap;
    },
  });

  const criteria: any[] = (config?.priority_criteria as any[]) || [];
  const guaranteed = (entries || []).filter((e: any) => e.pcd_locomotor && e.result_status === "contemplado");
  const _contemplated = (entries || []).filter((e: any) => e.result_status === "contemplado");
  const _waitList = (entries || []).filter((e: any) => e.result_status === "lista_espera");

  // Step 1: Guaranteed spots for PcD locomotor
  const handleGuaranteedSpots = async () => {
    if (!entries?.length || !schools?.length) return;
    setProcessing(true);
    const pcdLocomotor = entries.filter((e: any) => e.pcd_locomotor && e.result_status === "inscrito");
    let assigned = 0;

    for (const entry of pcdLocomotor) {
      if (!entry.address_latitude || !entry.address_longitude) continue;
      // Find closest school with vacancy
      let bestSchool: any = null;
      let bestDist = Infinity;
      for (const school of schools) {
        if (!school.latitude || !school.longitude) continue;
        const dist = haversineKm(
          Number(entry.address_latitude), Number(entry.address_longitude),
          Number(school.latitude), Number(school.longitude)
        );
        if (dist < bestDist) { bestDist = dist; bestSchool = school; }
      }
      if (bestSchool) {
        await supabase.from("enrollment_lottery_entries").update({
          result_status: "contemplado",
          result_school_id: bestSchool.id,
          priority_score: 99999,
          result_position: 0,
          elimination_reason: `Vaga garantida (PcD locomotor) — ${bestSchool.name} (${bestDist.toFixed(1)}km)`,
        } as any).eq("id", entry.id);

        await supabase.from("enrollment_lottery_log").insert({
          lottery_config_id: configId,
          action: "vaga_garantida_pcd",
          entry_id: entry.id,
          details: { school_id: bestSchool.id, school_name: bestSchool.name, distance_km: bestDist.toFixed(2) },
        } as any);
        assigned++;
      }
    }

    setProcessing(false);
    toast.success(`${assigned} vagas garantidas (PcD locomotor)`);
    setStep(1);
    queryClient.invalidateQueries({ queryKey: ["lottery-entries"] });
  };

  // Step 2: Calculate priority scores
  const handleScoring = async () => {
    if (!entries?.length) return;
    setProcessing(true);
    const remaining = entries.filter((e: any) => e.result_status === "inscrito");

    for (const entry of remaining) {
      let score = 0;
      for (const c of criteria.filter((c: any) => c.is_active)) {
        if (c.code === "BAIXA_RENDA") {
          const bracket = (entry as any).income_bracket;
          if (bracket === "Extrema pobreza") score += c.weight;
          else if (bracket === "Pobreza") score += Math.round(c.weight * 0.75);
          else if (bracket === "Baixa renda") score += Math.round(c.weight * 0.5);
          continue;
        }
        const matches =
          (c.code === "PCD" && entry.is_pcd) ||
          (c.code === "TEA" && entry.is_tea) ||
          (c.code === "VIOLENCIA" && entry.is_violence_dependent) ||
          (c.code === "ACOLHIMENTO" && entry.is_in_shelter) ||
          (c.code === "IRMAOS" && entry.has_sibling_at_school) ||
          (c.code === "REDE_PUBLICA" && entry.is_from_public_network) ||
          (c.code === "REPETENTE" && entry.is_repeater) ||
          (c.code === "BOLSA_FAMILIA" && entry.is_bolsa_familia);
        if (matches) score += c.weight;
      }

      // Proximity bonus
      if (entry.address_latitude && entry.school_preference_1) {
        const school = schools?.find(s => s.id === entry.school_preference_1);
        if (school?.latitude && school?.longitude) {
          const dist = haversineKm(Number(entry.address_latitude), Number(entry.address_longitude), Number(school.latitude), Number(school.longitude));
          if (dist <= 1) score += 500;
          else if (dist <= 2) score += 300;
          else if (dist <= 3) score += 100;
        }
      }

      await supabase.from("enrollment_lottery_entries").update({ priority_score: score } as any).eq("id", entry.id);
    }

    setProcessing(false);
    toast.success("Scores calculados!");
    setStep(2);
    queryClient.invalidateQueries({ queryKey: ["lottery-entries"] });
  };

  // Step 3: Run lottery
  const handleLottery = async () => {
    setLotteryRunning(true);
  };

  const onLotteryComplete = async () => {
    setLotteryRunning(false);
    setProcessing(true);

    const remaining = entries?.filter((e: any) => e.result_status === "inscrito") || [];
    // Assign random lottery numbers
    const withNumbers = remaining.map(e => ({ ...e, lottery_number: Math.floor(Math.random() * 999999) }));
    // Sort by priority_score DESC, lottery_number DESC
    withNumbers.sort((a, b) => (b.priority_score || 0) - (a.priority_score || 0) || (b.lottery_number - a.lottery_number));

    // Clone vacancy map
    const vacRemaining: Record<string, Record<string, number>> = JSON.parse(JSON.stringify(vacancyInfo || {}));

    for (let i = 0; i < withNumbers.length; i++) {
      const entry = withNumbers[i];
      const prefs = [entry.school_preference_1, entry.school_preference_2, entry.school_preference_3].filter(Boolean);
      let assigned = false;

      for (const schoolId of prefs) {
        const schoolVac = vacRemaining[schoolId!];
        if (schoolVac && (schoolVac[entry.desired_grade] || 0) > 0) {
          schoolVac[entry.desired_grade]--;
          await supabase.from("enrollment_lottery_entries").update({
            lottery_number: entry.lottery_number,
            result_status: "contemplado",
            result_school_id: schoolId,
            result_position: i + 1,
            elimination_reason: null,
          } as any).eq("id", entry.id);

          await supabase.from("enrollment_lottery_log").insert({
            lottery_config_id: configId,
            action: "contemplado",
            entry_id: entry.id,
            details: { lottery_number: entry.lottery_number, priority_score: entry.priority_score, school_id: schoolId, position: i + 1 },
          } as any);
          assigned = true;
          break;
        }
      }

      if (!assigned) {
        await supabase.from("enrollment_lottery_entries").update({
          lottery_number: entry.lottery_number,
          result_status: "lista_espera",
          result_position: i + 1,
          elimination_reason: `Sem vagas nas escolas preferidas. Score: ${entry.priority_score}. Sorteio nº: ${entry.lottery_number}.`,
        } as any).eq("id", entry.id);

        await supabase.from("enrollment_lottery_log").insert({
          lottery_config_id: configId,
          action: "lista_espera",
          entry_id: entry.id,
          details: { lottery_number: entry.lottery_number, priority_score: entry.priority_score, position: i + 1 },
        } as any);
      }
    }

    // Update config status
    await supabase.from("enrollment_lottery_configs").update({ status: "sorteio_realizado" } as any).eq("id", configId!);

    setProcessing(false);
    setStep(3);
    toast.success("Sorteio realizado com sucesso!");
    queryClient.invalidateQueries({ queryKey: ["lottery-entries", "lottery-config"] });
  };

  const handleExportCsv = () => {
    if (!entries?.length) return;
    const sorted = [...entries].sort((a: any, b: any) => (a.result_position || 999) - (b.result_position || 999));
    const headers = ["Posição", "Nome", "Série", "Score", "Nº Sorteio", "Status", "Motivo"];
    const rows = sorted.map((e: any) => [
      e.result_position || "", e.student_name, e.desired_grade,
      e.priority_score, e.lottery_number || "", e.result_status, e.elimination_reason || "",
    ]);
    exportToCsv("resultado-sorteio", headers, rows);
  };

  const allResults = [...(entries || [])].sort((a: any, b: any) => (a.result_position || 999) - (b.result_position || 999));

  return (
    <div className="space-y-4">
      {/* Steps */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className={`cursor-pointer border-2 ${step >= 0 ? "border-primary" : "border-muted"}`} onClick={() => !processing && handleGuaranteedSpots()}>
          <CardContent className="pt-6 text-center">
            <ShieldCheck className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="font-semibold">Etapa 1</p>
            <p className="text-sm text-muted-foreground">Vagas Garantidas (PcD)</p>
            {guaranteed.length > 0 && <Badge className="mt-2 bg-success">{guaranteed.length} atribuídos</Badge>}
          </CardContent>
        </Card>

        <Card className={`cursor-pointer border-2 ${step >= 1 ? "border-primary" : "border-muted"}`} onClick={() => step >= 1 && !processing && handleScoring()}>
          <CardContent className="pt-6 text-center">
            <Calculator className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="font-semibold">Etapa 2</p>
            <p className="text-sm text-muted-foreground">Classificação por Prioridade</p>
          </CardContent>
        </Card>

        <Card className={`cursor-pointer border-2 ${step >= 2 ? "border-primary" : "border-muted"}`}>
          <CardContent className="pt-6 text-center">
            <Dices className="h-8 w-8 mx-auto mb-2 text-primary" />
            <p className="font-semibold">Etapa 3</p>
            <p className="text-sm text-muted-foreground">Sorteio e Atribuição</p>
          </CardContent>
        </Card>
      </div>

      {processing && (
        <div className="flex items-center justify-center py-8 gap-2 text-primary">
          <Loader2 className="h-6 w-6 animate-spin" /> Processando...
        </div>
      )}

      {step >= 2 && !processing && (
        <Card>
          <CardContent className="pt-6">
            <LotterySorteioPainel isRunning={lotteryRunning} onComplete={onLotteryComplete} />
            {!lotteryRunning && step < 3 && (
              <div className="text-center">
                <Button onClick={handleLottery} size="lg" className="gap-2 h-16 text-lg px-8">
                  <Dices className="h-6 w-6" /> REALIZAR SORTEIO
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {step >= 3 && (
        <>
          <div className="flex gap-2">
            <Button onClick={handleExportCsv} variant="outline" className="gap-2">
              <Download className="h-4 w-4" /> Exportar CSV
            </Button>
          </div>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Trophy className="h-5 w-5" /> Resultado do Sorteio</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pos.</TableHead>
                      <TableHead>Nome</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Nº Sorteio</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Motivo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allResults.map((e: any) => (
                      <TableRow key={e.id} className={
                        e.result_status === "contemplado" ? "bg-success/10" :
                        e.result_status === "lista_espera" ? "bg-warning/10" : ""
                      }>
                        <TableCell>{e.result_position || "—"}</TableCell>
                        <TableCell className="font-medium">{e.student_name}</TableCell>
                        <TableCell className="font-mono">{e.priority_score}</TableCell>
                        <TableCell className="font-mono">{e.lottery_number || "—"}</TableCell>
                        <TableCell>
                          <Badge className={
                            e.result_status === "contemplado" ? "bg-success" :
                            e.result_status === "lista_espera" ? "bg-warning" : ""
                          }>{e.result_status}</Badge>
                        </TableCell>
                        <TableCell className="text-xs max-w-[300px] truncate">{e.elimination_reason || "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
