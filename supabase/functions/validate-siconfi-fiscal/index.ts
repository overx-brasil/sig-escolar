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
 * SIG Escolar V.2.0 - EF-10: SICONFI Fiscal Validation
 * Valida dados do RREO (Relatório Resumido da Execução Orçamentária) 
 * contra despesas locais consolidadas do SIGESCOLAR
 */

const requestSchema = z.object({
  exercicio: z.number().int().min(2020).max(2030),
  municipio_ibge: z.string().length(7),
  referencia_periodo: z.string().regex(/^\d{4}-\d{2}$/), // formato YYYY-MM
});

serve(async (req) => {
  // 1. Preflight
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const traceId = crypto.randomUUID();
  console.log(`[${traceId}] Iniciando validação SICONFI vs Despesas Locais...`);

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

    const { exercicio, municipio_ibge, referencia_periodo } = result.data;
    const [ano, mes] = referencia_periodo.split('-').map(Number);

    // 4. Buscar dados externos do SICONFI (já sincronizados)
    const { data: siconfiData, error: siconfiError } = await supabase
      .from('external_siconfi_rreo')
      .select('despesa_corrente_liquida, total_despesas')
      .eq('governo_id', (await supabase.auth.getUser()).data.user?.id) // Simplificado
      .eq('exercicio', exercicio)
      .eq('periodo', mes) // Assumindo que periodo é mensal
      .single();

    if (siconfiError && siconfiError.code !== 'PGRST116') { // PGRST116 = no rows returned
      throw new Error(`Erro ao buscar dados SICONFI: ${siconfiError.message}`);
    }

    // 5. Buscar despesas locais consolidadas
    const { data: despesasLocais, error: despesasError } = await supabase
      .from('expenses')
      .select('valor')
      .eq('municipio_ibge', municipio_ibge)
      .gte('data', `${ano}-${mes.toString().padStart(2, '0')}-01`)
      .lt('data', `${ano}-${((mes % 12) + 1).toString().padStart(2, '0')}-01`);

    if (despesasError) throw new Error(`Erro ao buscar despesas locais: ${despesasError.message}`);

    const totalDespesasLocais = despesasLocais?.reduce((sum, item) => sum + (item.valor || 0), 0) || 0;
    const totalDespesasSiconfi = siconfiData?.total_despesas || 0;
    const despesaCorrenteSiconfi = siconfiData?.despesa_corrente_liquida || 0;

    // 6. Calcular diferenças
    const diferencaValor = totalDespesasSiconfi - totalDespesasLocais;
    const diferencaPercentual = totalDespesasSiconfi !== 0 
      ? (diferencaValor / totalDespesasSiconfi) * 100 
      : 0;

    // 7. Determinar status da validação
    const TOLERANCIA_PERCENTUAL = 5.0; // 5% de tolerância
    const status = Math.abs(diferencaPercentual) <= TOLERANCIA_PERCENTUAL 
      ? 'validado' 
      : 'divergencia';

    // 8. Registrar relatório de validação
    const { error: reportError } = await supabase
      .from('data_validation_reports')
      .insert({
        validation_type: 'siconfi_fiscal',
        reference_period: referencia_periodo,
        local_total: totalDespesasLocais,
        external_total: totalDespesasSiconfi,
        difference_amount: diferencaValor,
        difference_percent: diferencaPercentual,
        status: status,
        validation_details: {
          comparacao: {
            despesa_corrente_liquida: {
              siconfi: despesaCorrenteSiconfi,
              local: null, // Não temos equivalente direto localmente
              diferenca: null
            },
            total_despesas: {
              siconfi: totalDespesasSiconfi,
              local: totalDespesasLocais,
              diferenca: diferencaValor
            }
          },
          tolerancia_aplicada: TOLERANCIA_PERCENTUAL,
          traceId
        }
      });

    if (reportError) throw new Error(`Erro ao registrar relatório: ${reportError.message}`);

    // 9. Gerar alerta se houver divergência significativa
    if (status === 'divergencia') {
      const { error: alertError } = await supabase
        .from('data_validation_alerts')
        .insert({
          report_id: (await supabase.from('data_validation_reports').select('id').order('created_at', { ascending: false }).limit(1)).data?.[0]?.id,
          alert_type: 'valor_divergente',
          severity: Math.abs(diferencaPercentual) > 15 ? 'alta' : 'media',
          message: `Divergência de ${diferencaPercentual.toFixed(2)}% entre SICONFI (R$ ${totalDespesasSiconfi.toFixed(2)}) e despesas locais (R$ ${totalDespesasLocais.toFixed(2)}) para ${referencia_periodo}`,
          is_resolved: false
        });

      if (alertError) console.warn(`Erro ao criar alerta: ${alertError.message}`);
    }

    // 10. Log de saúde da API
    await supabase.from("api_health_monitor").insert({
      api_name: "SICONFI_VALIDATION",
      status: "UP",
      last_check: new Date().toISOString()
    });

    console.log(`[${traceId}] Validação SICONFI concluída. Status: ${status}, Diferença: ${diferencaPercentual.toFixed(2)}%`);

    return jsonResponse({
      success: true,
      traceId,
      message: "Validação concluída com sucesso",
      validacao: {
        exercicio,
        referencia_periodo,
        siconfi_total_despesas: totalDespesasSiconfi,
        locais_total_despesas: totalDespesasLocais,
        diferenca_absoluta: diferencaValor,
        diferenca_percentual: diferencaPercentual,
        status: status,
        tolerancia_aplicada: TOLERANCIA_PERCENTUAL
      }
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro crítico:`, err.message);
    
    // Log Error Health
    const supabase = createServiceClient();
    await supabase.from("api_health_monitor").insert({
      api_name: "SICONFI_VALIDATION",
      status: "DEGRADED",
      error_log: err.message,
      last_check: new Date().toISOString()
    });

    return errorResponse(err.message, 500);
  }
});