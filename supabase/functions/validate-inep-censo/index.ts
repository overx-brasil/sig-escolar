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
 * SIG Escolar V.2.0 - EF-10: INEP Censo Validation
 * Valida dados do Censo Escolar INEP contra alunos ativos no SIGESCOLAR
 */

const requestSchema = z.object({
  ano_censo: z.number().int().min(2020).max(2030),
  municipio_ibge: z.string().length(7),
  escola_inep_code: z.string().optional(), // Código da escola no INEP (opcional para validação específica)
});

serve(async (req) => {
  // 1. Preflight
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const traceId = crypto.randomUUID();
  console.log(`[${traceId}] Iniciando validação INEP Censo vs Alunos Ativos...`);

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

    const { ano_censo, municipio_ibge, escola_inep_code } = result.data;

    // 4. Buscar dados externos do INEP Censo (já sincronizados)
    let inepQuery = supabase
      .from('external_inep_censo')
      .select('*')
      .eq('ano_censo', ano_censo);

    if (escola_inep_code) {
      // Se especificada uma escola específica, buscamos pelo código INEP
      // Nota: Seria necessário mapear escola_inep_code para escola_id no SIG
      // Por enquanto, faremos validação por município
      console.warn(`[${traceId}] Validação por escola específica não implementada totalmente. Fazendo validação municipal.`);
    }

    // Buscar escolas do município no SIG para fazer o mapeamento
    const { data: sigEscolas, error: escolasError } = await supabase
      .from('schools')
      .select('id, inep_code')
      .eq('municipio_ibge', municipio_ibge);

    if (escolasError) throw new Error(`Erro ao buscar escolas do município: {escolasError.message}`);

    if (!sigEscolas || sigEscolas.length === 0) {
      throw new Error(`Nenhuma escola encontrada para o município IBGE ${municipio_ibge}`);
    }

    // Criar mapa de INEP code -> SIG id para facilitar o lookup
    const inepToSigMap = new Map();
    sigEscolas.forEach(escola => {
      if (escola.inep_code) {
        inepToSigMap.set(escola.inep_code, escola.id);
      }
    });

    // Buscar dados do INEP para as escolas do município
    const { data: inepData, error: inepError } = await supabase
      .from('external_inep_censo')
      .select('*')
      .eq('ano_censo', ano_censo)
      .in('escola_id', Array.from(inepToSigMap.values()));

    if (inepError) throw new Error(`Erro ao buscar dados INEP: {inepError.message}`);

    // 5. Buscar alunos ativos no SIG
    const { data: alunosAtivos, error: alunosError } = await supabase
      .from('students')
      .select('school_id, status')
      .eq('status', 'ativo')
      .in('school_id', sigEscolas.map(e => e.id));

    if (alunosError) throw new Error(`Erro ao buscar alunos ativos: {alunosError.message}`);

    // 6. Agregar dados por escola
    const inepTotaisPorEscola = new Map();
    inepData?.forEach(registro => {
      const current = inepTotaisPorEscola.get(registro.escola_id) || {
        matriculas_infantil: 0,
        matriculas_fundamental_i: 0,
        matriculas_fundamental_ii: 0,
        matriculas_medio: 0,
        matriculas_especial: 0,
        total_matriculas: 0
      };

      inepTotaisPorEscola.set(registro.escola_id, {
        matriculas_infantil: current.matriculas_infantil + (registro.matriculas_infantil || 0),
        matriculas_fundamental_i: current.matriculas_fundamental_i + (registro.matriculas_fundamental_i || 0),
        matriculas_fundamental_ii: current.matriculas_fundamental_ii + (registro.matriculas_fundamental_ii || 0),
        matriculas_medio: current.matriculas_medio + (registro.matriculas_medio || 0),
        matriculas_especial: current.matriculas_especial + (registro.matriculas_especial || 0),
        total_matriculas: current.total_matriculas + (registro.total_matriculas || 0)
      });
    });

    const alunosAtivosPorEscola = new Map();
    alunosAtivos?.forEach(aluno => {
      const current = alunosAtivosPorEscola.get(aluno.school_id) || 0;
      alunosAtivosPorEscola.set(aluno.school_id, current + 1);
    });

    // 7. Comparar e calcular diferenças
    let totalDiferencaMatriculas = 0;
    let totalMatriculasInep = 0;
    let totalMatriculasSIG = 0;
    const detalhesPorEscola = [];

    for (const [escolaId, inepTotais] of inepTotaisPorEscola) {
      const sigTotal = alunosAtivosPorEscola.get(escolaId) || 0;
      const inepTotal = inepTotais.total_matriculas;
      const diferenca = inepTotal - sigTotal;
      
      totalDiferencaMatriculas += diferenca;
      totalMatriculasInep += inepTotal;
      totalMatriculasSIG += sigTotal;

      detalhesPorEscola.push({
        escola_id: escolaId,
        inep_total: inepTotal,
        sig_total: sigTotal,
        diferenca: diferenca,
        percentual_diferenca: inepTotal !== 0 ? (diferenca / inepTotal) * 100 : 0,
        detalhes_incep: {
          infantil: inepTotais.matriculas_infantil,
          fundamental_i: inepTotais.matriculas_fundamental_i,
          fundamental_ii: inepTotais.matriculas_fundamental_ii,
          medio: inepTotais.matriculas_medio,
          especial: inepTotais.matriculas_especial
        }
      });
    }

    // 8. Determinar status da validação
    const TOLERANCIA_PERCENTUAL = 3.0; // 3% de tolerância para dados educacionais
    const diferencaPercentual = totalMatriculasInep !== 0 
      ? (totalDiferencaMatriculas / totalMatriculasInep) * 100 
      : 0;

    const status = Math.abs(diferencaPercentual) <= TOLERANCIA_PERCENTUAL 
      ? 'validado' 
      : 'divergencia';

    // 9. Registrar relatório de validação
    const { error: reportError } = await supabase
      .from('data_validation_reports')
      .insert({
        validation_type: 'inep_censo',
        reference_period: ano_censo.toString(),
        local_total: totalMatriculasSIG,
        external_total: totalMatriculasInep,
        difference_amount: totalDiferencaMatriculas,
        difference_percent: diferencaPercentual,
        status: status,
        validation_details: {
          comparacao_por_etapa: {
            // Para simplificação, estamos mostrando apenas totais aqui
            // Em uma implementação completa, seria por etapa de ensino
            total_matriculas: {
              inep: totalMatriculasInep,
              sig: totalMatriculasSIG,
              diferenca: totalDiferencaMatriculas
            }
          },
          escolas_analisadas: detalhesPorEscola.length,
          tolerancia_aplicada: TOLERANCIA_PERCENTUAL,
          traceId
        }
      });

    if (reportError) throw new Error(`Erro ao registrar relatório: {reportError.message}`);

    // 10. Gerar alertas se houver divergências significativas
    if (status === 'divergencia') {
      const severidade = Math.abs(diferencaPercentual) > 10 ? 'alta' : 'media';
      
      const { error: alertError } = await supabase
        .from('data_validation_alerts')
        .insert({
          report_id: (await supabase.from('data_validation_reports').select('id').order('created_at', { ascending: false }).limit(1)).data?.[0]?.id,
          alert_type: 'valor_divergente',
          severity: severidade,
          message: `Divergência de ${diferencaPercentual.toFixed(2)}% entre Censo INEP (${totalMatriculasInep} matrículas) e alunos ativos no SIG (${totalMatriculasSIG} matrículas) para o ano ${ano_censo}`,
          is_resolved: false
        });

      if (alertError) console.warn(`Erro ao criar alerta: {alertError.message}`);
    }

    // 11. Log de saúde da validação
    await supabase.from("api_health_monitor").insert({
      api_name: "INEP_CENSO_VALIDATION",
      status: "UP",
      last_check: new Date().toISOString()
    });

    console.log(`[${traceId}] Validação INEP Censo concluída. Status: ${status}, Diferença: ${diferencaPercentual.toFixed(2)}%`);

    return jsonResponse({
      success: true,
      traceId,
      message: "Validação concluída com sucesso",
      validacao: {
        ano_censo,
        municipio_ibge,
        inep_total_matriculas: totalMatriculasInep,
        sig_total_matriculas: totalMatriculasSIG,
        diferenca_absoluta: totalDiferencaMatriculas,
        diferenca_percentual: diferencaPercentual,
        status: status,
        tolerancia_aplicada: TOLERANCIA_PERCENTUAL,
        escolas_analisadas: detalhesPorEscola.length
      }
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro crítico:`, err.message);
    
    // Log Error Health
    const supabase = createServiceClient();
    await supabase.from("api_health_monitor").insert({
      api_name: "INEP_CENSO_VALIDATION",
      status: "DEGRADED",
      error_log: err.message,
      last_check: new Date().toISOString()
    });

    return errorResponse(err.message, 500);
  }
});