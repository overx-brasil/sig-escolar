import { supabase } from "@/integrations/supabase/client";
import { pqcCryptoService } from "../security/PQCCryptoService";

export interface TechnicalReport {
  id?: string;
  school_id: string;
  academic_year: number;
  report_type: 'LAUDO_GHG' | 'INVENTARIO_CARBONO' | 'SELO_ESG' | 'RELATORIO_MRV';
  title: string;
  rt_name: string;
  rt_crea_number: string;
  rt_crea_state: string;
  content: any;
  signature_hash: string;
}

export class ESGReportService {
  private static instance: ESGReportService;

  private constructor() {}

  public static getInstance(): ESGReportService {
    if (!ESGReportService.instance) {
      ESGReportService.instance = new ESGReportService();
    }
    return ESGReportService.instance;
  }

  /**
   * Gera um Laudo Técnico GHG assinado com PQC
   * Atende item 507/508 do EAP
   */
  async generateTechnicalReport(
    schoolId: string, 
    year: number, 
    rtInfo: { name: string, crea: string, state: string }
  ): Promise<TechnicalReport> {
    
    // 1. Coletar dados MRV consolidados para o laudo
    const { data: records, error: mrvError } = await supabase
      .from('mrv_records')
      .select('*')
      .eq('school_id', schoolId)
      .eq('academic_year', year);

    if (mrvError) throw mrvError;
    if (!records || records.length === 0) {
      throw new Error("Não há dados MRV suficientes para gerar o laudo técnico.");
    }

    const totalCO2 = records.reduce((acc, r) => acc + (Number(r.co2e_kg) || 0), 0);

    // 2. Montar estrutura do laudo (ISO 14064 compliance)
    const content = {
      sections: [
        { title: "Resumo Executivo", text: `Emissões totais calculadas: ${totalCO2.toFixed(2)} kg CO2e.` },
        { title: "Metodologia", text: "Protocolo SIGEscolar v2.0 baseado em GHG Protocol e ISO 14064-1." },
        { title: "Detalhamento por Escopo", data: this.aggregateByScope(records) }
      ],
      metadata: {
        engine_version: "SIG-C v2.1",
        pqc_enabled: true
      }
    };

    // 3. Assinatura Digital do RT via PQC (Post-Quantum Signature)
    // Isso substitui/complementa a assinatura CREA tradicional com segurança quântica
    const signaturePayload = JSON.stringify({ schoolId, year, totalCO2, rtInfo });
    const pqcSignature = await pqcCryptoService.signDocument(signaturePayload, `rt_sk_${rtInfo.crea}`);

    // 4. Salvar o Laudo
    const report: Omit<TechnicalReport, 'id'> = {
      school_id: schoolId,
      academic_year: year,
      report_type: 'LAUDO_GHG',
      title: `Laudo de Emissões GHG — Ciclo ${year}`,
      rt_name: rtInfo.name,
      rt_crea_number: rtInfo.crea,
      rt_crea_state: rtInfo.state,
      content,
      signature_hash: pqcSignature
    };

    const { data, error } = await supabase
      .from('esg_technical_reports')
      .insert(report)
      .select()
      .single();

    if (error) throw error;
    return data as TechnicalReport;
  }

  private aggregateByScope(records: any[]) {
    return {
      scope1: records.filter(r => r.scope === 1).reduce((acc, r) => acc + Number(r.co2e_kg), 0),
      scope2: records.filter(r => r.scope === 2).reduce((acc, r) => acc + Number(r.co2e_kg), 0),
      scope3: records.filter(r => r.scope === 3).reduce((acc, r) => acc + Number(r.co2e_kg), 0)
    };
  }
}

export const esgReportService = ESGReportService.getInstance();
