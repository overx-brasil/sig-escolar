import { z } from "zod";

export const prosperityOpportunitySchema = z.object({
  id: z.string(),
  priority: z.enum(["low", "medium", "high", "critical"]),
  title: z.string(),
  description: z.string(),
  relatedProgram: z.string(),
  estimatedImpactValue: z.number().optional(),
  confidence: z.number().min(0).max(100),
  suggestedDeadline: z.string(),
  suggestedResponsible: z.string(),
  status: z.enum(["open", "in_progress", "resolved", "ignored"]),
  recommendedAction: z.string(),
  source: z.string(),
  lastUpdated: z.string(),
  isDemo: z.boolean().default(false),
});

export const prosperityRiskSchema = z.object({
  id: z.string(),
  category: z.enum([
    "Evasão",
    "Frequência crítica",
    "Merenda/PNAE",
    "Transporte/PNATE",
    "Educacenso",
    "Prestação de contas",
    "LGPD",
    "Contratos"
  ]),
  title: z.string(),
  severity: z.enum(["low", "medium", "high", "critical"]),
  probability: z.enum(["low", "medium", "high"]),
  impactText: z.string(),
  financialImpact: z.number().optional(),
  evidence: z.array(z.string()),
  mitigationAction: z.string(),
  source: z.string(),
  lastUpdated: z.string(),
  isDemo: z.boolean().default(false),
});

export const ruralSchoolSignalSchema = z.object({
  id: z.string(),
  schoolName: z.string(),
  schoolId: z.string(),
  enrolledStudents: z.number(),
  potentialEligibility: z.enum(["low", "medium", "high"]),
  indications: z.array(z.string()),
  estimatedImpactValue: z.number().optional(),
  confidence: z.number().min(0).max(100),
  recommendedAction: z.string(),
  source: z.string(),
  lastUpdated: z.string(),
  isDemo: z.boolean().default(false),
});

export const recommendedActionSchema = z.object({
  id: z.string(),
  title: z.string(),
  reason: z.string(),
  impact: z.string(),
  urgency: z.enum(["low", "medium", "high", "critical"]),
  complexity: z.enum(["low", "medium", "high"]),
  source: z.string(),
  isDemo: z.boolean().default(false),
});

export type ProsperityOpportunity = z.infer<typeof prosperityOpportunitySchema>;
export type ProsperityRisk = z.infer<typeof prosperityRiskSchema>;
export type RuralSchoolSignal = z.infer<typeof ruralSchoolSignalSchema>;
export type RecommendedAction = z.infer<typeof recommendedActionSchema>;

export type ConfidenceLevel = "low" | "medium" | "high";
export type ImpactLevel = "low" | "medium" | "high" | "critical";
export type RiskLevel = "low" | "medium" | "high" | "critical";
export type DataSource = "Educacenso" | "FNDE" | "SIOPE" | "Internal" | "AI";
export type EvidenceItem = string;
