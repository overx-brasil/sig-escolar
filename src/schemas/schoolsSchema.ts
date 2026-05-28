import { z } from "zod";

export const schoolSchema = z.object({
  id: z.string().uuid().or(z.string().startsWith("school-")), // Permite IDs UUID ou IDs de mock
  name: z.string().min(3, "Nome da escola é obrigatório"),
  code_inep: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  neighborhood: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  cep: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  principal_name: z.string().nullable().optional(),
  max_students: z.number().int().nonnegative().optional().default(0),
  is_active: z.boolean().optional().default(true),
  created_at: z.string().optional(),
});

export const schoolListSchema = z.array(schoolSchema);

export type School = z.infer<typeof schoolSchema>;
