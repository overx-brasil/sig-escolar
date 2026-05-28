import { z } from "zod";

export const classSchema = z.object({
  id: z.string().uuid().or(z.string().startsWith("class-")),
  school_id: z.string().min(1),
  name: z.string().min(2),
  grade_level: z.string().nullable().optional(),
  shift: z.string().nullable().optional(),
  academic_year: z.number().int().optional().default(new Date().getFullYear()),
  room: z.string().nullable().optional(),
  max_students: z.number().int().optional().default(30),
  is_active: z.boolean().optional().default(true),
  regente_teacher_id: z.string().nullable().optional(),
  schools: z.object({
    name: z.string()
  }).nullable().optional(),
});

export const classListSchema = z.array(classSchema);

export type Class = z.infer<typeof classSchema>;
