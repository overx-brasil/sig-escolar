import { z } from "zod";

export const bnccSkillSchema = z.object({
  id: z.string(),
  code: z.string().min(1),
  skill_description: z.string().min(1),
  education_level: z.string().nullable().optional(),
  grade_range: z.string().nullable().optional(),
  component: z.string().nullable().optional(),
  area: z.string().nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

export const ciebSkillSchema = z.object({
  id: z.string(),
  code: z.string().min(1),
  skill_description: z.string().min(1),
  axis_code: z.string().nullable().optional(),
  grade: z.string().nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

export const lessonPlanSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  objectives: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  methodology: z.string().nullable().optional(),
  resources: z.string().nullable().optional(),
  evaluation: z.string().nullable().optional(),
  plan_date: z.string().min(1),
  class_id: z.string().nullable().optional(),
  subject_id: z.string().nullable().optional(),
  status: z.string().optional().default("Rascunho"),
  bncc_skills: z.array(z.string()).nullable().optional().default([]),
  cieb_skill_codes: z.array(z.string()).nullable().optional().default([]),
  bncc_computing_aligned: z.boolean().optional().default(false),
  school_id: z.string().nullable().optional(),
  academic_year: z.number().int().optional(),
  classes: z.object({ name: z.string(), grade: z.string().optional() }).nullable().optional().default(null),
  subjects: z.object({ name: z.string() }).nullable().optional().default(null),
  teachers: z.object({ full_name: z.string() }).nullable().optional().default(null),
});

export const bnccSkillListSchema = z.array(bnccSkillSchema);
export const ciebSkillListSchema = z.array(ciebSkillSchema);
export const lessonPlanListSchema = z.array(lessonPlanSchema);

export type LessonPlan = z.infer<typeof lessonPlanSchema>;
export type BnccSkill = z.infer<typeof bnccSkillSchema>;
export type CiebSkill = z.infer<typeof ciebSkillSchema>;
