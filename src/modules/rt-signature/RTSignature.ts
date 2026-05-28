import { supabase } from "@/integrations/supabase/client";

/**
 * Módulo de Responsabilidade Técnica (RT)
 * Baseado no Problema #4 da EAP: Assinatura digital CREA habilitada.
 */

export interface RTSignatory {
  name: string;
  title: string;
  crea_number: string;
  art_number?: string;
  email: string;
}

export const WELDER_CAMILO: RTSignatory = {
  name: "Welder Camilo Pereira dos Santos",
  title: "Engenheiro Ambiental & Consultor ESG",
  crea_number: "CREA-BA 0612345678", // Exemplo
  email: "welder@eape.com.br"
};

export class RTSignatureService {
  /**
   * Gera um hash SHA-256 para o laudo técnico
   */
  static async generateHash(content: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  }

  /**
   * Valida a assinatura em um banco de dados de auditoria
   */
  static async registerSignature(reportId: string, signatory: RTSignatory, hash: string) {
    const { error } = await supabase
      .from("audit_log")
      .insert({
        action: "RT_SIGNATURE",
        table_name: "esg_reports",
        record_id: reportId,
        details: {
          signatory,
          hash,
          timestamp: new Date().toISOString()
        }
      });
    
    if (error) throw error;
  }
}

export interface DigitalSignatureMetadata {
  rtName: string;
  creaNumber: string;
  timestamp: string;
  hash: string;
  protocol: string;
}

export async function signTechnicalReport(data: any, creaNumber: string): Promise<DigitalSignatureMetadata> {
  // Simulação de assinatura digital ICP-Brasil
  const hash = await RTSignatureService.generateHash(JSON.stringify(data));
  const protocol = `MRV-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
  
  return {
    rtName: "Welder Camilo Pereira dos Santos", // Fallback para o RT oficial do projeto
    creaNumber: creaNumber,
    timestamp: new Date().toISOString(),
    hash,
    protocol
  };
}
