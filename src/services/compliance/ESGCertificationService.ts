import { supabase } from "@/integrations/supabase/client";
import { pqcCryptoService } from "../security/PQCCryptoService";

export type ESGCertificationLevel = 'BRONZE' | 'PRATA' | 'OURO' | 'DIAMANTE';

export interface ESGCertification {
  id?: string;
  school_id: string;
  academic_year: number;
  score_e: number;
  score_s: number;
  score_g: number;
  total_score?: number;
  level: ESGCertificationLevel;
  status: string;
}

export class ESGCertificationService {
  private static instance: ESGCertificationService;

  private constructor() {}

  public static getInstance(): ESGCertificationService {
    if (!ESGCertificationService.instance) {
      ESGCertificationService.instance = new ESGCertificationService();
    }
    return ESGCertificationService.instance;
  }

  /**
   * Avalia uma escola e emite a Certificação ESG (Selo ESG)
   * Regra de Ponderação: E(40%) + S(35%) + G(25%)
   */
  async certifySchool(schoolId: string, year: number): Promise<ESGCertification> {
    // 1. Coletar scores (Em um cenário real, isso viria de cálculos complexos)
    // Para o MVP da Fase 3, vamos buscar a média de conformidade MRV
    const { data: mrvRecords } = await supabase
      .from('mrv_records')
      .select('co2e_kg, cross_validation_status')
      .eq('school_id', schoolId)
      .eq('academic_year', year);

    const validationRate = mrvRecords 
      ? (mrvRecords.filter(r => r.cross_validation_status === 'VALIDADO').length / mrvRecords.length) || 0
      : 0;

    // Simulação de Scores baseados na maturidade do sistema
    const score_e = 60 + (validationRate * 40); // Ambiental baseado na validação MRV
    const score_s = 75; // Social (Padrão inicial)
    const score_g = 80; // Governança (Baseado na transparência PQC)

    // 2. Cálculo do Total Score (Ponderado)
    const total_score = (score_e * 0.40) + (score_s * 0.35) + (score_g * 0.25);

    // 3. Determinar o Nível
    let level: ESGCertificationLevel = 'BRONZE';
    if (total_score >= 90) level = 'DIAMANTE';
    else if (total_score >= 80) level = 'OURO';
    else if (total_score >= 70) level = 'PRATA';

    // 4. Buscar Laudo Técnico RT para vincular à certificação
    const { data: report } = await supabase
      .from('esg_technical_reports')
      .select('id')
      .eq('school_id', schoolId)
      .eq('academic_year', year)
      .single();

    // 5. Gerar Assinatura PQC do Selo
    const certPayload = JSON.stringify({ schoolId, year, total_score, level });
    const qrCode = await pqcCryptoService.signDocument(certPayload, "esg_certification_authority_sk");

    // 6. Persistir Certificação
    const { data, error } = await supabase
      .from('esg_certifications')
      .insert({
        school_id: schoolId,
        academic_year: year,
        score_e,
        score_s,
        score_g,
        level,
        certified: true,
        rt_signature_id: report?.id,
        qr_code: qrCode,
        status: 'ATIVA'
      })
      .select()
      .single();

    if (error) throw error;
    return data as ESGCertification;
  }
}

export const esgCertificationService = ESGCertificationService.getInstance();
