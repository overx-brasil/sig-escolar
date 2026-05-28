import { z } from "zod";

export const teacherSchema = z.object({
  id: z.string().uuid().or(z.string().startsWith("teacher-")),
  full_name: z.string().min(3),
  cpf: z.string().nullable().optional(),
  contact_phone: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  functional_status: z.string().optional().default("Ativo"),
  education_level: z.string().nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

export const teacherListSchema = z.array(teacherSchema);

export type Teacher = z.infer<typeof teacherSchema>;
