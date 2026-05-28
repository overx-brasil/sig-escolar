import { z } from "zod";

export const auditLogSchema = z.object({
  id: z.string().uuid().or(z.string().startsWith("log-")),
  user_id: z.string().nullable().optional(),
  user_name: z.string().nullable().optional(),
  action: z.string().min(1),
  module: z.string().min(1),
  description: z.string().nullable().optional(),
  table_name: z.string().nullable().optional(),
  record_id: z.string().nullable().optional(),
  created_at: z.string().optional(),
  school_id: z.string().nullable().optional(),
});

export const auditLogListSchema = z.array(auditLogSchema);

export type AuditLog = z.infer<typeof auditLogSchema>;
