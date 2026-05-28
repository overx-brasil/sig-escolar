// ESG Calculator — Pure functions for ESG score computation
// Inspired by Dennis Ritchie's Unix philosophy: small composable functions

import { supabase } from "@/integrations/supabase/client";
import { EMISSION_FACTORS, getESGLevel } from "@/lib/esgHelpers";

export interface CarbonInventoryResult {
  digitalDocs: number;
  paperSaved: number;
  paperCO2: number;
  totalKm: number;
  transportCO2: number;
  remoteHours: number;
  remoteCO2: number;
  foodWasteAvoided: number;
  wasteCO2: number;
  kitchenCO2: number;
  totalSaved: number;
  treesEquivalent: number;
}

export interface ESGScoreResult {
  eScore: number;
  sScore: number;
  gScore: number;
  esgTotal: number;
  esgLevel: string;
  // E sub-scores
  ePaper: number;
  eCO2: number;
  eFood: number;
  eTransport: number;
  // S sub-scores
  sAttendance: number;
  sInclusion: number;
  sBusca: number;
  sMeals: number;
  sUniform: number;
  // G sub-scores
  gAudit: number;
  gFinancial: number;
  gLgpd: number;
  gEducacenso: number;
  gDataQuality: number;
}

/** Fetch carbon inventory data for a single school */
export async function calcCarbonForSchool(
  schoolId: string,
  year: number,
  month: number
): Promise<CarbonInventoryResult> {
  // School profiles for audit log queries
  const { data: schoolProfiles } = await supabase
    .from("profiles").select("id").eq("school_id", schoolId);
  const schoolUserIds = (schoolProfiles ?? []).map((p) => p.id);

  let digitalDocs = 0;
  if (schoolUserIds.length > 0) {
    const { count } = await supabase
      .from("audit_log")
      .select("*", { count: "exact", head: true })
      .eq("action", "INSERT")
      .in("user_id", schoolUserIds)
      .gte("created_at", `${year}-${String(month).padStart(2, "0")}-01`);
    digitalDocs = count || 0;
  }
  const paperSaved = digitalDocs * 3;
  const paperCO2 = paperSaved * EMISSION_FACTORS.PAPEL_A4;

  // Transport
  const { data: routes } = await supabase
    .from("transport_routes").select("km_total").eq("school_id", schoolId);
  const totalKm = (routes ?? []).reduce((s: number, r: any) => s + Number(r.km_total || 0), 0);
  const transportCO2 = totalKm * 0.05 * 20 * EMISSION_FACTORS.DIESEL_KM;

  // Remote lessons
  const { data: schoolClasses } = await supabase
    .from("classes").select("id").eq("school_id", schoolId);
  const schoolClassIds = (schoolClasses ?? []).map((c) => c.id);
  let remoteHours = 0;
  if (schoolClassIds.length > 0) {
    const { count } = await supabase
      .from("remote_lessons" as any)
      .select("*", { count: "exact", head: true })
      .eq("is_published", true)
      .in("class_id", schoolClassIds);
    remoteHours = count || 0;
  }
  const remoteCO2 = remoteHours * EMISSION_FACTORS.AULA_REMOTA_KM * EMISSION_FACTORS.DIESEL_KM;

  // Meal waste
  const { data: losses } = await supabase
    .from("meal_stock_movements")
    .select("quantity").eq("school_id", schoolId).eq("movement_type", "Perda");
  const wasteKg = (losses ?? []).reduce((s: number, l: any) => s + Number(l.quantity || 0), 0) * 0.1;
  const foodWasteAvoided = Math.max(0, 50 - wasteKg);
  const wasteCO2 = foodWasteAvoided * EMISSION_FACTORS.ALIMENTO_KG;

  // Kitchen deliveries
  let kitchenCO2 = 0;
  const { data: kitchenDeliveries } = await (supabase.from("kitchen_meal_deliveries") as any)
    .select("total_co2_kg").eq("school_id", schoolId);
  if (kitchenDeliveries?.length > 0) {
    kitchenCO2 = kitchenDeliveries.reduce((sum: number, d: any) => sum + (Number(d.total_co2_kg) || 0), 0);
  }

  const totalSaved = paperCO2 + transportCO2 + remoteCO2 + wasteCO2;
  const treesEquivalent = (totalSaved - kitchenCO2) / EMISSION_FACTORS.ARVORE_ANO;

  return {
    digitalDocs, paperSaved, paperCO2, totalKm, transportCO2,
    remoteHours, remoteCO2, foodWasteAvoided, wasteCO2, kitchenCO2,
    totalSaved, treesEquivalent,
  };
}

/** Calculate ESG scores for a single school */
export async function calcESGScoresForSchool(
  schoolId: string,
  year: number,
  month: number,
  carbon: CarbonInventoryResult
): Promise<ESGScoreResult> {
  // Student count
  const { count: totalStudents } = await supabase
    .from("students").select("*", { count: "exact", head: true }).eq("school_id", schoolId);
  const studentCount = totalStudents || 1;

  // --- E sub-scores ---
  const ePaper = Math.min(100, (carbon.paperSaved / (studentCount * 3)) * 100);
  const eCO2 = Math.min(100, (carbon.totalSaved / (studentCount * 0.5)) * 100);
  const wasteKg = Math.max(0, 50 - carbon.foodWasteAvoided);
  const eFood = Math.min(100, ((50 - wasteKg) / 50) * 100);
  const eTransport = carbon.totalKm > 0 ? 70 : 30;
  const eScore = ePaper * 0.3 + eCO2 * 0.3 + eFood * 0.2 + eTransport * 0.2;

  // --- S sub-scores ---
  const { data: schoolClasses } = await supabase
    .from("classes").select("id").eq("school_id", schoolId);
  const classIds = (schoolClasses ?? []).map((c) => c.id);

  let presentCount = 0, totalAttendanceCount = 0;
  if (classIds.length > 0) {
    const { count: pCnt } = await supabase.from("attendance")
      .select("*", { count: "exact", head: true }).eq("status", "Presente").in("class_id", classIds);
    presentCount = pCnt || 0;
    const { count: tCnt } = await supabase.from("attendance")
      .select("*", { count: "exact", head: true }).in("class_id", classIds);
    totalAttendanceCount = tCnt || 0;
  }
  const sAttendance = totalAttendanceCount ? (presentCount / totalAttendanceCount) * 100 : 50;

  // Inclusion
  const sInclusion = await calcInclusionScore(schoolId, classIds);

  // Busca ativa
  const { count: resolvedCases } = await supabase.from("busca_ativa_cases")
    .select("*", { count: "exact", head: true }).eq("school_id", schoolId).eq("status", "Resolvido");
  const { count: totalCases } = await supabase.from("busca_ativa_cases")
    .select("*", { count: "exact", head: true }).eq("school_id", schoolId);
  const sBusca = totalCases ? ((resolvedCases || 0) / totalCases) * 100 : 50;

  // Meals
  const { count: mealServingsCount } = await supabase.from("meal_servings")
    .select("*", { count: "exact", head: true }).eq("school_id", schoolId)
    .gte("serving_date", `${year}-${String(month).padStart(2, "0")}-01`);
  const sMeals = Math.min(100, ((mealServingsCount || 0) / (studentCount * 20)) * 100) || 60;

  // Uniforms
  const { count: uniformCount } = await supabase.from("uniform_distributions")
    .select("*", { count: "exact", head: true }).eq("school_id", schoolId).eq("academic_year", year);
  const sUniform = Math.min(100, ((uniformCount || 0) / studentCount) * 100) || 40;

  const sScore = sAttendance * 0.3 + sInclusion * 0.2 + sBusca * 0.2 + sMeals * 0.15 + sUniform * 0.15;

  // --- G sub-scores ---
  const gAudit = carbon.digitalDocs > 0 ? 80 : 30;
  const { count: expWithInvoice } = await (supabase.from("expenses") as any)
    .select("*", { count: "exact", head: true }).not("invoice_number", "is", null);
  const { count: expTotal } = await (supabase.from("expenses") as any)
    .select("*", { count: "exact", head: true });
  const gFinancial = expTotal ? ((expWithInvoice || 0) / expTotal) * 100 : 60;

  const { count: lgpdAccepted } = await (supabase.from("profiles") as any)
    .select("*", { count: "exact", head: true }).eq("lgpd_consent", true);
  const { count: profilesTotal } = await (supabase.from("profiles") as any)
    .select("*", { count: "exact", head: true });
  const gLgpd = profilesTotal ? ((lgpdAccepted || 0) / profilesTotal) * 100 : 50;
  const gEducacenso = 50;
  const gDataQuality = 60;
  const gScore = gAudit * 0.25 + gFinancial * 0.25 + gLgpd * 0.25 + gEducacenso * 0.25;

  const esgTotal = eScore * 0.40 + sScore * 0.35 + gScore * 0.25;
  const esgLevel = getESGLevel(esgTotal);

  return {
    eScore, sScore, gScore, esgTotal, esgLevel,
    ePaper, eCO2, eFood, eTransport,
    sAttendance, sInclusion, sBusca, sMeals, sUniform,
    gAudit, gFinancial, gLgpd, gEducacenso, gDataQuality,
  };
}

/** Calculate inclusion sub-score for Social pillar */
async function calcInclusionScore(schoolId: string, classIds: string[]): Promise<number> {
  const { count: pcdCount } = await supabase.from("students")
    .select("*", { count: "exact", head: true }).eq("school_id", schoolId).eq("has_disability", true);
  const totalPcd = pcdCount || 0;
  if (totalPcd === 0) return 0;

  const { data: pcdStudents } = await supabase.from("students")
    .select("id").eq("school_id", schoolId).eq("has_disability", true);
  const pcdIds = (pcdStudents ?? []).map((s: any) => s.id);

  // PEI coverage
  let pcdWithPei = 0;
  if (pcdIds.length > 0) {
    const { count } = await supabase.from("pei_plans")
      .select("*", { count: "exact", head: true }).in("student_id", pcdIds).eq("status", "Ativo");
    pcdWithPei = count || 0;
  }
  const peiCoverage = (pcdWithPei / totalPcd) * 40;

  // PcD attendance
  let freqScore = 15;
  if (pcdIds.length > 0 && classIds.length > 0) {
    const { count: pcdPresent } = await (supabase.from("attendance") as any)
      .select("*", { count: "exact", head: true }).eq("status", "Presente")
      .in("student_id", pcdIds).in("class_id", classIds);
    const { count: pcdTotal } = await (supabase.from("attendance") as any)
      .select("*", { count: "exact", head: true })
      .in("student_id", pcdIds).in("class_id", classIds);
    const pcdFreq = pcdTotal ? ((pcdPresent || 0) / pcdTotal) * 100 : 0;
    freqScore = pcdFreq >= 85 ? 30 : (pcdFreq / 85) * 30;
  }

  // PEI goals
  let goalsScore = 0;
  if (pcdIds.length > 0) {
    const { count: goalsTotal } = await (supabase.from("pei_goals") as any)
      .select("*", { count: "exact", head: true }).in("student_id", pcdIds);
    const { count: goalsAchieved } = await (supabase.from("pei_goals") as any)
      .select("*", { count: "exact", head: true }).in("student_id", pcdIds).eq("status", "Atingida");
    goalsScore = goalsTotal ? ((goalsAchieved || 0) / goalsTotal) * 30 : 0;
  }

  return Math.min(100, peiCoverage + freqScore + goalsScore);
}
