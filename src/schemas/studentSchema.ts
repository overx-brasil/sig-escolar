import { z } from "zod";

export const studentSchema = z.object({
  id: z.string().uuid().or(z.string().startsWith("student-")),
  full_name: z.string().min(3),
  birth_date: z.string().nullable().optional(),
  cpf: z.string().nullable().optional(),
  nis: z.string().nullable().optional(),
  school_id: z.string().nullable().optional(),
  situation: z.string().optional().default("Matriculado"),
  gender: z.string().nullable().optional(),
  guardian_name: z.string().nullable().optional(),
  guardian_phone: z.string().nullable().optional(),
  address_street: z.string().nullable().optional(),
  address_neighborhood: z.string().nullable().optional(),
  is_active: z.boolean().optional().default(true),
  schools: z.object({
    name: z.string()
  }).nullable().optional(),
});

export const studentListSchema = z.array(studentSchema);

export type Student = z.infer<typeof studentSchema>;
