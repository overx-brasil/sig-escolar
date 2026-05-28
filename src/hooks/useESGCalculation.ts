// Custom hook encapsulating ESG calculation orchestration
// Inspired by Bjarne Stroustrup: efficient abstraction with zero overhead

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { getESGLevel } from "@/lib/esgHelpers";
import { calcCarbonForSchool, calcESGScoresForSchool } from "@/lib/esgCalculator";

interface SchoolRef {
  id: string;
  name: string;
}

export function useESGCalculation() {
  const queryClient = useQueryClient();
  const [calculating, setCalculating] = useState(false);
  const [progress, setProgress] = useState(0);

  const calculate = async (schools: SchoolRef[], year: number) => {
    setCalculating(true);
    setProgress(0);
    try {
      const currentMonth = new Date().getMonth() + 1;
      let totalScore = 0;

      for (let i = 0; i < schools.length; i++) {
        const school = schools[i];
        setProgress(Math.round(((i + 1) / schools.length) * 100));

        // Step 1: Carbon inventory
        const carbon = await calcCarbonForSchool(school.id, year, currentMonth);

        await supabase.from("carbon_inventory").upsert({
          school_id: school.id, month: currentMonth, year,
          digital_documents_count: carbon.digitalDocs,
          paper_pages_saved: carbon.paperSaved,
          paper_co2_saved: carbon.paperCO2,
          transport_km_optimized: carbon.totalKm,
          transport_co2_saved: carbon.transportCO2,
          remote_lessons_hours: carbon.remoteHours,
          remote_co2_saved: carbon.remoteCO2,
          food_waste_avoided_kg: carbon.foodWasteAvoided,
          food_waste_co2_saved: carbon.wasteCO2,
          total_co2_saved: carbon.totalSaved,
          trees_equivalent: carbon.treesEquivalent,
          calculated_at: new Date().toISOString(),
        }, { onConflict: "school_id,month,year" });

        // Step 2: ESG scores
        const scores = await calcESGScoresForSchool(school.id, year, currentMonth, carbon);
        totalScore += scores.esgTotal;

        await supabase.from("esg_scores").upsert({
          school_id: school.id, month: currentMonth, year,
          e_score: scores.eScore, s_score: scores.sScore, g_score: scores.gScore,
          esg_total: scores.esgTotal, esg_level: scores.esgLevel,
          e_paper_digital_pct: scores.ePaper, e_co2_reduction: scores.eCO2,
          e_food_waste_reduction: scores.eFood, e_transport_efficiency: scores.eTransport,
          s_attendance_rate: scores.sAttendance, s_inclusion_pcd: scores.sInclusion,
          s_active_search_resolved: scores.sBusca, s_meal_coverage: scores.sMeals,
          s_uniform_coverage: scores.sUniform,
          g_audit_compliance: scores.gAudit, g_financial_transparency: scores.gFinancial,
          g_lgpd_compliance: scores.gLgpd, g_educacenso_completion: scores.gEducacenso,
          g_data_quality: scores.gDataQuality,
          calculated_at: new Date().toISOString(),
        }, { onConflict: "school_id,month,year" });
      }

      const avgScore = schools.length ? totalScore / schools.length : 0;
      toast.success(
        `ESG calculado para ${schools.length} escolas. Score médio: ${avgScore.toFixed(0)}/100 (${getESGLevel(avgScore)})`
      );
      queryClient.invalidateQueries({ queryKey: ["esg-scores"] });
      queryClient.invalidateQueries({ queryKey: ["carbon-inventory"] });
    } catch (err: any) {
      toast.error("Erro ao calcular ESG: " + err.message);
    } finally {
      setCalculating(false);
      setProgress(0);
    }
  };

  return { calculate, calculating, progress };
}
