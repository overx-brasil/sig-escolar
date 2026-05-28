import { supabase } from "@/integrations/supabase/client";

export interface StrategyDiagnosis {
  id: string;
  goal_id: string;
  indicator: string;
  current_status: "on_track" | "at_risk" | "failing";
  trend: "improving" | "stable" | "declining";
  suggestion: string;
  impact_finance: number;
}

export class StrategyAdvisor {
  private static instance: StrategyAdvisor;
  
  private constructor() {}

  public static getInstance(): StrategyAdvisor {
    if (!StrategyAdvisor.instance) {
      StrategyAdvisor.instance = new StrategyAdvisor();
    }
    return StrategyAdvisor.instance;
  }

  /**
   * Analyzes all active goals and generates strategic diagnoses
   */
  async getStrategicDiagnoses(academicYear: number): Promise<StrategyDiagnosis[]> {
    console.log(`[StrategyAdvisor] Analyzing PME for year ${academicYear}`);
    
    // In a real scenario, this would aggregate data from 'school_goals'
    const { data: goals } = await supabase
      .from("school_goals")
      .select("*")
      .eq("academic_year", academicYear);

    const diagnoses: StrategyDiagnosis[] = [];

    goals?.forEach(goal => {
      const pct = (goal.current_value / goal.target_value) * 100;
      
      if (pct < 60) {
        diagnoses.push({
          id: crypto.randomUUID(),
          goal_id: goal.id,
          indicator: goal.indicator,
          current_status: "at_risk",
          trend: "declining",
          suggestion: `Reforçar acompanhamento pedagógico na unidade X para atingir a meta de ${goal.indicator}.`,
          impact_finance: 25000 // Estimated loss of federal bonus
        });
      }
    });

    return diagnoses;
  }
}

export const strategyAdvisor = StrategyAdvisor.getInstance();
