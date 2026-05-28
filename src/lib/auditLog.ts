import { supabase } from "@/integrations/supabase/client";

interface AuditLogEntry {
  action: string;
  table_name: string;
  record_id?: string;
  module?: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  user_name?: string;
  // ESG Metadata
  acknowledged_by?: string;
  trace_id?: string;
  criteria?: string;
}

export async function logAudit(entry: AuditLogEntry) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("audit_log").insert({
      ...entry,
      user_id: user?.id || null,
      user_name: entry.user_name || user?.email || null,
      acknowledged_by: entry.acknowledged_by || null,
      trace_id: entry.trace_id || null,
      criteria: entry.criteria || null,
    });
  } catch (e) {
    console.error("Audit log error:", e);
  }
}
