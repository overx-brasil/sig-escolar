/**
 * ============================================================================
 * TRILHA DE AUDITORIA MRV (Audit Trail)
 * ============================================================================
 * Garante a imutabilidade e rastreabilidade dos registros de carbono.
 * Cada alteração gera um novo hash SHA-256 e versão.
 */

import { supabase } from "@/integrations/supabase/client";

export interface AuditRecord {
  id: string;
  table_name: string;
  record_id: string;
  old_value: any;
  new_value: any;
  hash: string;
  version: number;
  created_at: string;
  created_by: string;
}

export class MRVAuditTrail {
  /**
   * Gera hash SHA-256 de um objeto para garantir integridade
   */
  static async generateHash(data: any): Promise<string> {
    const encoder = new TextEncoder();
    const content = JSON.stringify(data);
    const buffer = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Registra uma alteração na trilha de auditoria
   */
  static async logChange(
    tableName: string, 
    recordId: string, 
    oldValue: any, 
    newValue: any, 
    userId: string
  ) {
    const hash = await this.generateHash(newValue);
    
    // Buscar última versão
    const { data: lastRecord } = await supabase
      .from("audit_log")
      .select("details")
      .eq("table_name", tableName)
      .eq("record_id", recordId)
      .order("created_at", { ascending: false })
      .limit(1);

    const version = (lastRecord?.[0]?.details?.version || 0) + 1;

    const { error } = await supabase
      .from("audit_log")
      .insert({
        action: "UPDATE",
        table_name: tableName,
        record_id: recordId,
        user_id: userId,
        details: {
          old_value: oldValue,
          new_value: newValue,
          hash: hash,
          version: version,
          timestamp: new Date().toISOString()
        }
      });

    if (error) throw error;
    return { hash, version };
  }
}
