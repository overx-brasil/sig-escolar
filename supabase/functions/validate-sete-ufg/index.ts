import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { 
  corsHeaders, 
  jsonResponse, 
  errorResponse, 
  validateAuth, 
  createServiceClient 
} from "../_shared/response.ts";

/**
 * SIG Escolar V.2.0 - EF-10: SETE/UFG Transporte Validation
 * Valida rotas do sistema SETE (UFG) contra rotas locais de transporte
 */

const requestSchema = z.object({
  municipio_ibge: z.string().length(7),
  referencia_data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // formato YYYY-MM-DD
  tipo_validacao: z.enum(['rota', 'ponto', 'tempo']).optional().default('rota'),
});

serve(async (req) => {
  // 1. Preflight
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const traceId = crypto.randomUUID();
  console.log(`[${traceId}] Iniciando validação SETE/UFG vs Rotas Locais...`);

  try {
    // 2. Auth & Client
    const { error: authError } = await validateAuth(req);
    if (authError) return authError;

    const supabase = createServiceClient();

    // 3. Validation
    const body = await req.json();
    const result = requestSchema.safeParse(body);
    
    if (!result.success) {
      console.warn(`[${traceId}] Erro de validação:`, result.error.format());
      return errorResponse("Parâmetros inválidos", 400);
    }

    const { municipio_ibge, referencia_data, tipo_validacao } = result.data;
    const [ano, mes, dia] = referencia_data.split('-').map(Number);

    // 4. Buscar dados externos do SETE/UFG (já sincronizados)
    const { data: seteData, error: seteError } = await supabase
      .from('external_sete_ufg_rotas')
      .select('*')
      .eq('municipio_ibge', municipio_ibge);

    if (seteError) throw new Error(`Erro ao buscar dados SETE/UFG: ${seteError.message}`);

    // 5. Buscar rotas locais de transporte
    const { data: rotasLocais, error: rotasError } = await supabase
      .from('transport_routes')
      .select('*')
      .eq('municipio_ibge', municipio_ibge);

    if (rotasError) throw new Error(`Erro ao buscar rotas locais: ${rotasError.message}`);

    // 6. Comparar e calcular diferenças baseado no tipo de validação
    let totalDiferenca = 0;
    let totalSETE = 0;
    let totalLocal = 0;
    const detalhesPorRota = [];

    switch (tipo_validacao) {
      case 'rota': {
        // Comparar quantidade de rotas
        totalSETE = seteData?.length || 0;
        totalLocal = rotasLocais?.length || 0;
        totalDiferenca = totalSETE - totalLocal;
        
        detalhesPorRota.push({
          tipo: 'quantidade_rotas',
          sete_total: totalSETE,
          local_total: totalLocal,
          diferenca: totalDiferenca,
          percentual_diferenca: totalSETE !== 0 ? (totalDiferenca / totalSETE) * 100 : 0
        });
        break;
      }
      
      case 'ponto': {
        // Comparar quantidade total de pontos de parada
        let setePontosTotal = 0;
        let localPontosTotal = 0;
        
        seteData?.forEach(rota => {
          const pontos = rota.pontos_parada || [];
          setePontosTotal += pontos.length;
        });
        
        // Para rotas locais, precisamos buscar nos transport_trips ou transport_students
        // Simplificando: vamos contar paradas por meio dos transport_students
        const { data: paradasLocais, error: paradasError } = await supabase
          .from('transport_students')
          .select('*')
          .eq('municipio_ibge', municipio_ibge);
        
        if (!paradasError) {
          localPontosTotal = paradasLocais?.length || 0;
        }
        
        totalDiferenca = setePontosTotal - localPontosTotal;
        totalSETE = setePontosTotal;
        totalLocal = localPontosTotal;
        
        detalhesPorRota.push({
          tipo: 'total_pontos_parada',
          sete_total: totalSETE,
          local_total: totalLocal,
          diferenca: totalDiferenca,
          percentual_diferenca: totalSETE !== 0 ? (totalDiferenca / totalSETE) * 100 : 0
        });
        break;
      }
      
      case 'tempo': {
        // Comparar tempo médio de viagem
        let seteTempoTotal = 0;
        let localTempoTotal = 0;
        let seteCount = 0;
        let localCount = 0;
        
        seteData?.forEach(rota => {
          if (rota.tempo_estimado_min) {
            seteTempoTotal += rota.tempo_estimado_min;
            seteCount++;
          }
        });
        
        // Para rotas locais, vamos buscar nos transport_trips o tempo estimado
        const { data: triplosLocais, error: triplosError } = await supabase
          .from('transport_trips')
          .select('tempo_estimado_min')
          .eq('municipio_ibge', municipio_ibge);
        
        if (!triplosError) {
          triplosLocais?.forEach(trip => {
            if (trip.tempo_estimado_min) {
              localTempoTotal += trip.tempo_estimado_min;
              localCount++;
            }
          });
        }
        
        const seteMedia = seteCount > 0 ? seteTempoTotal / seteCount : 0;
        const localMedia = localCount > 0 ? localTempoTotal / localCount : 0;
        totalDiferenca = seteMedia - localMedia;
        totalSETE = seteMedia;
        totalLocal = localMedia;
        
        detalhesPorRota.push({
          tipo: 'tempo_medio_viagem',
          sete_total: seteMedia,
          local_total: localMedia,
          diferenca: totalDiferenca,
          percentual_diferenca: seteMedia !== 0 ? (totalDiferenca / seteMedia) * 100 : 0
        });
        break;
      }
    }

    // 7. Determinar status da validação
    const TOLERANCIA_PERCENTUAL = 10.0; // 10% de tolerância para dados de transporte
    const diferencaPercentual = totalSETE !== 0 
      ? Math.abs((totalDiferenca / totalSETE) * 100) 
      : 0;

    const status = diferencaPercentual <= TOLERANCIA_PERCENTUAL 
      ? 'validado' 
      : 'divergencia';

    // 8. Registrar relatório de validação
    const { error: reportError } = await supabase
      .from('data_validation_reports')
      .insert({
        validation_type: 'sete_ufg_transporte',
        reference_period: referencia_data,
        local_total: totalLocal,
        external_total: totalSETE,
        difference_amount: totalDiferenca,
        difference_percent: diferencaPercentual,
        status: status,
        validation_details: {
          tipo_validacao: tipo_validacao,
          tolerancia_aplicada: TOLERANCIA_PERCENTUAL,
          traceId,
          comparacao_detalhada: detalhesPorRota
        }
      });

    if (reportError) throw new Error(`Erro ao registrar relatório: ${reportError.message}`);

    // 9. Gerar alertas se houver divergências significativas
    if (status === 'divergencia') {
      const severidade = diferencaPercentual > 20 ? 'alta' : 'media';
      
      const { error: alertError } = await supabase
        .from('data_validation_alerts')
        .insert({
          report_id: (await supabase.from('data_validation_reports').select('id').order('created_at', { ascending: false }).limit(1)).data?.[0]?.id,
          alert_type: 'valor_divergente',
          severity: severidade,
          message: `Divergência de ${diferencaPercentual.toFixed(2)}% entre SETE/UFG e transporte local para ${tipo_validacao} na data ${referencia_data}`,
          is_resolved: false
        });

      if (alertError) console.warn(`Erro ao criar alerta: ${alertError.message}`);
    }

    // 10. Log de saúde da validação
    await supabase.from("api_health_monitor").insert({
      api_name: "SETE_UFG_VALIDATION",
      status: "UP",
      last_check: new Date().toISOString()
    });

    console.log(`[${traceId}] Validação SETE/UFG concluída. Status: ${status}, Diferença: ${diferencaPercentual.toFixed(2)}%`);

    return jsonResponse({
      success: true,
      traceId,
      message: "Validação concluída com sucesso",
      validacao: {
        municipio_ibge,
        referencia_data,
        tipo_validacao,
        sete_total: totalSETE,
        local_total: totalLocal,
        diferenca_absoluta: totalDiferenca,
        diferenca_percentual: diferencaPercentual,
        status: status,
        tolerancia_aplicada: TOLERANCIA_PERCENTUAL,
        detalhes_comparacao: detalhesPorRota
      }
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro crítico:`, err.message);
    
    // Log Error Health
    const supabase = createServiceClient();
    await supabase.from("api_health_monitor").insert({
      api_name: "SETE_UFG_VALIDATION",
      status: "DEGRADED",
      error_log: err.message,
      last_check: new Date().toISOString()
    });

    return errorResponse(err.message, 500);
  }
});