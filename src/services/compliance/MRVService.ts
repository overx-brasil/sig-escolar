import { supabase } from "@/integrations/supabase/client";
import { pqcCryptoService } from "../security/PQCCryptoService";
import { CrossValidationService } from "../gov/crossValidationService";

export interface MRVRecord {
  id?: string;
  school_id: string;
  academic_year: number;
  emission_factor_id: number;
  scope: number;
  input_value: number;
  input_unit: string;
  co2e_kg: number;
  data_source_document?: string;
  cross_validation_status?: string;
}

export interface EmissionFactor {
  id: number;
  name: string;
  scope: number;
  unit: string;
  factor: number;
}

export class MRVService {
  private static instance: MRVService;

  private constructor() {}

  public static getInstance(): MRVService {
    if (!MRVService.instance) {
      MRVService.instance = new MRVService();
    }
    return MRVService.instance;
  }

  /**
   * Obtém todos os 12 fatores de emissão oficiais do protocolo SIGEscolar
   */
  async getEmissionFactors(): Promise<EmissionFactor[]> {
    const { data, error } = await supabase
      .from('emission_factors')
      .select('*')
      .eq('is_active', true)
      .order('id');
    
    if (error) throw error;
    return data as EmissionFactor[];
  }

  /**
   * Registra um novo dado MRV com cálculo automático de CO2e e assinatura PQC
   */
  async collectData(record: Omit<MRVRecord, 'co2e_kg' | 'id'>): Promise<MRVRecord> {
    // 1. Buscar o fator de emissão para o cálculo
    const factors = await this.getEmissionFactors();
    const factor = factors.find(f => f.id === record.emission_factor_id);
    
    if (!factor) throw new Error(`Fator de emissão ${record.emission_factor_id} não encontrado.`);

    // 2. Cálculo Real (Protocolo MRV v1.0)
    const co2e_kg = record.input_value * factor.factor;

    // 3. Gerar Hash de Integridade PQC para a Trilha de Auditoria
    const payload = JSON.stringify({ ...record, co2e_kg });
    const pqcSignature = await pqcCryptoService.signDocument(payload, "mrv_collector_sk");

    // 4. Persistir no Banco de Dados
    const { data, error } = await supabase
      .from('mrv_records')
      .upsert({
        ...record,
        co2e_kg,
        data_hash: pqcSignature,
        cross_validation_status: 'COLETADO'
      }, {
        onConflict: 'school_id, academic_year, emission_factor_id'
      })
      .select()
      .single();

    if (error) throw error;

    // 5. Registrar na Trilha de Auditoria MRV Imutável
    await supabase.from('mrv_audit_trail').insert({
      record_id: data.id,
      action: 'CREATE',
      new_value: data,
      hash: pqcSignature
    });

    return data as MRVRecord;
  }

  /**
   * Orquestra a validação cruzada real contra APIs governamentais (ANEEL/ANP/IBGE)
   * Atende item 516 da Fase 2 do EAP
   */
  async orchestrateValidation(recordId: string): Promise<any> {
    const { data: record, error: fetchError } = await supabase
      .from('mrv_records')
      .select('*, schools(city, name)')
      .eq('id', recordId)
      .single();

    if (fetchError || !record) throw new Error("Registro MRV não encontrado.");

    let validationResult;

    // Mapeamento de Fatores para Bases Governamentais
    switch (record.emission_factor_id) {
      case 5: // Energia Elétrica (Escopo 2) -> ANEEL
        validationResult = await CrossValidationService.validateEnergy(record.school_id, record.input_value);
        break;
      case 1: 
      case 2:
      case 3: // Combustíveis (Escopo 1) -> ANP
        validationResult = await CrossValidationService.validateFuels(record.input_value, record.input_unit);
        break;
      default: // Demais -> IBGE / Benchmarking Local
        validationResult = await CrossValidationService.validateDemographics("2312205"); // Código Santa Quitéria
        break;
    }

    // Registrar o resultado na tabela de validações externas
    const { error: valError } = await supabase
      .from('mrv_external_validations')
      .insert({
        record_id: recordId,
        source_name: validationResult.source,
        reference_id: validationResult.refCode,
        matched: validationResult.status === 'VALIDATED',
        confidence: validationResult.score > 0.9 ? 'alta' : 'media',
        notes: validationResult.message
      });

    if (valError) throw valError;

    // Atualizar o status do registro principal
    const newStatus = validationResult.status === 'VALIDATED' ? 'VALIDADO' : 'CORRIGIDO';
    const { error: updateError } = await supabase
      .from('mrv_records')
      .update({ cross_validation_status: newStatus })
      .eq('id', recordId);

    if (updateError) throw updateError;

    return validationResult;
  }
}

export const mrvService = MRVService.getInstance();
