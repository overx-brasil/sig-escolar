import { z } from "zod";

export const ruralSchoolSignalSchema = z.object({
  id: z.string(),
  schoolName: z.string(),
  schoolId: z.string(),
  enrolledStudents: z.number(),
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
    distanceToNearestUrbanCenter: z.number().optional(), // in km
    zoneType: z.enum(["rural", "peri-urban", "urban"]),
  }),
  potentialEligibility: z.enum(["low", "medium", "high"]),
  indications: z.array(z.string()),
  estimatedImpactValue: z.number().optional(),
  confidence: z.number().min(0).max(100),
  recommendedAction: z.string(),
  source: z.string(),
  lastUpdated: z.string(),
  isDemo: z.boolean().default(false),
});

export const ruralEligibilityCriteriaSchema = z.object({
  program: z.enum(["PDDE Campo", "PNAE", "PNATE", "FNDE Rural", "Outros"]),
  requirements: z.array(z.string()),
  currentStatus: z.enum(["not_evaluated", "partially_compliant", "fully_compliant"]),
  missingEvidence: z.array(z.string()),
  actionItems: z.array(z.string()),
});

export type RuralSchoolSignal = z.infer<typeof ruralSchoolSignalSchema>;
export type RuralEligibilityCriteria = z.infer<typeof ruralEligibilityCriteriaSchema>;