import { supabase } from "@/integrations/supabase/client";
import { pqcCryptoService } from "../security/PQCCryptoService";

/**
 * SBCEService — Sistema Brasileiro de Comércio de Emissões
 * 
 * Implementa a exportação de dados em conformidade com a Lei 15.042/2024.
 * Este serviço consolida inventários GHG e laudos técnicos para submissão oficial.
 */
export class SBCEService {
  private static instance: SBCEService;

  private constructor() {}

  public static getInstance(): SBCEService {
    if (!SBCEService.instance) {
      SBCEService.instance = new SBCEService();
    }
    return SBCEService.instance;
  }

  /**
   * Gera o payload oficial para o SBCE em conformidade com a Lei 15.042/2024.
   * Inclui assinaturas PQC para garantir a integridade dos créditos de carbono.
   */
  async generateSBCEPayload(schoolId: string, year: number): Promise<any> {
    // 1. Coletar dados MRV validados (Scientific Credibility - Fase 2)
    const { data: records, error: mrvError } = await supabase
      .from('mrv_records')
      .select('*, schools(name, code_inep, city, state)')
      .eq('school_id', schoolId)
      .eq('academic_year', year)
      .eq('cross_validation_status', 'VALIDADO');

    if (mrvError || !records || records.length === 0) {
      throw new Error("Dados MRV validados insuficientes para exportação SBCE. Realize a validação cruzada primeiro.");
    }

    const school = (records[0] as any).schools;

    // 2. Coletar o Laudo Técnico RT associado
    const { data: report, error: reportError } = await supabase
      .from('esg_technical_reports')
      .select('*')
      .eq('school_id', schoolId)
      .eq('academic_year', year)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (reportError) throw new Error("Laudo Técnico RT não encontrado para este ciclo. É necessária a assinatura CREA para exportação SBCE.");

    // 3. Consolidação de Emissões por Escopo
    const summary = {
      scope1: records.filter(r => r.scope === 1).reduce((acc, r) => acc + Number(r.co2e_kg), 0),
      scope2: records.filter(r => r.scope === 2).reduce((acc, r) => acc + Number(r.co2e_kg), 0),
      scope3: records.filter(r => r.scope === 3).reduce((acc, r) => acc + Number(r.co2e_kg), 0),
    };

    // 4. Estrutura de Conformidade SBCE (Lei 15.042/2024)
    const sbcePayload = {
      protocol_version: "SBCE-V1-BR-2026",
      reporting_entity: {
        legal_name: school.name,
        tax_id: school.code_inep, // Identificador único educacional
        location: `${school.city}, ${school.state}, Brasil`,
        sector: "Educação Pública Municipal"
      },
      period: {
        base_year: year,
        generation_date: new Date().toISOString(),
        mrv_compliance: "ISO-14064-1"
      },
      ghg_inventory: {
        total_co2e_kg: summary.scope1 + summary.scope2 + summary.scope3,
        breakdown: summary,
        verified_records_count: records.length
      },
      technical_verification: {
        rt_responsible: report.rt_name,
        rt_registry: `${report.rt_crea_state}-${report.rt_crea_number}`,
        pqc_signature_ref: report.signature_hash,
        verification_status: "AUDITED_AND_SEALED"
      },
      carbon_credits_eligibility: {
        eligible: true,
        methodology: "SIGEscolar Educational Carbon Method v2.1",
        pqc_interlock_id: `quip:sbce:${crypto.randomUUID().substring(0,8)}`
      }
    };

    // 5. Selo de Transmissão Federativa via PQC
    const transmissionSeal = await pqcCryptoService.signDocument(
      JSON.stringify(sbcePayload), 
      "sbce_transmission_gateway_sk"
    );

    return {
      ...sbcePayload,
      transmission_pqc_seal: transmissionSeal
    };
  }

  /**
   * Exporta o arquivo para download no formato JSON-SBCE
   */
  async exportFile(schoolId: string, year: number) {
    const payload = await this.generateSBCEPayload(schoolId, year);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SBCE_RELATO_${schoolId}_${year}.json`;
    link.click();
    URL.revokeObjectURL(url);
    return payload;
  }
}

export const sbceService = SBCEService.getInstance();
