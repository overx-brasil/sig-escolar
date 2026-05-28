import { supabase } from "../integrations/supabase/client";

/**
 * Script de Geração de Dataset Estratégico (ECM v2.1)
 * Gera dados para 100+ escolas para simulação de rede municipal.
 */
async function seedMRVDataset() {
  console.log("🚀 Iniciando geração de dataset metropolitano (500+ escolas)...");

  // 1. Gerar Escolas em Larga Escala
  const districts = ["Centro", "Zona Norte", "Zona Sul", "Zona Leste", "Zona Oeste", "Distrito Industrial", "Área Rural"];
  const schoolTypes = ["Escola Municipal", "CIEP", "Centro de Excelência", "Unidade Escolar", "Escola de Tempo Integral"];

  for (let i = 1; i <= 550; i++) {
    const district = districts[i % districts.length];
    const type = schoolTypes[i % schoolTypes.length];
    const schoolName = `${type} — ${district} Unit #${i}`;
    
    const { data: school, error: schoolError } = await supabase
      .from('schools')
      .upsert({
        name: schoolName,
        city: 'Santa Quitéria',
        neighborhood: district,
        state: 'CE',
        is_active: true
      }, { onConflict: 'name' })
      .select()
      .single();

    if (schoolError) continue;

    const schoolId = school.id;
    const records = [];

    // Gerar 2 ciclos (2025 e 2026) para análise histórica
    const years = [2025, 2026];
    
    for (const year of years) {
      // Fator 1: Diesel (Escopo 1)
      records.push({
        school_id: schoolId,
        academic_year: year,
        emission_factor_id: 1,
        scope: 1,
        input_value: 1000 + Math.random() * 5000,
        input_unit: 'Litros',
        cross_validation_status: Math.random() > 0.4 ? 'VALIDADO' : 'COLETADO'
      });

      // Fator 5: Energia Elétrica (Escopo 2)
      records.push({
        school_id: schoolId,
        academic_year: year,
        emission_factor_id: 5,
        scope: 2,
        input_value: 2000 + Math.random() * 8000,
        input_unit: 'kWh',
        cross_validation_status: Math.random() > 0.3 ? 'VALIDADO' : 'COLETADO'
      });
    }

    for (const record of records) {
      const factor = record.emission_factor_id === 1 ? 2.68 : 0.0857;
      const co2e_kg = record.input_value * factor;

      await supabase
        .from('mrv_records')
        .upsert({
          ...record,
          co2e_kg,
          data_hash: `pqc_metropolis_hash_${Math.random().toString(36).substring(7)}`
        }, { onConflict: 'school_id, academic_year, emission_factor_id' });
    }

    // Gerar Certificação Simulada para 2026
    if (i % 2 === 0) { // Certificar 50% das escolas
        const total_score = 65 + Math.random() * 30;
        const level = total_score > 90 ? 'DIAMANTE' : total_score > 80 ? 'OURO' : total_score > 70 ? 'PRATA' : 'BRONZE';
        
        await supabase.from('esg_certifications').upsert({
            school_id: schoolId,
            academic_year: 2026,
            score_e: total_score - 10,
            score_s: 85,
            score_g: 90,
            level,
            certified: true,
            status: 'ATIVA'
        }, { onConflict: 'school_id, academic_year' });
    }

    if (i % 50 === 0) console.log(`✅ ${i} escolas metropolitanas processadas...`);
  }

  console.log("✨ Dataset de 550 escolas (2 ciclos) gerado com sucesso.");
}

seedMRVDataset();
