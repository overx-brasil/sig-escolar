// ============================================================================
// EDGE FUNCTION: check-federal-eligibility
// ============================================================================
// Executa 9 verificações de elegibilidade federal no banco
// Retorna: checks[], total_elegivel_reais, total_bloqueado_reais, score_maturidade
// ============================================================================
// Conformidade: Lei I (Zod), Lei II (traceId + log JSON)
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

// --- SCHEMA DE ENTRADA (Lei I) ---
const InputSchema = z.object({
  municipio_id: z.string().uuid(),
});

type FederalCheck = {
  code: string;
  descricao: string;
  status: 'ELEGIVEL' | 'PARCIAL' | 'BLOQUEADO' | 'PENDENTE';
  detalhe: string;
  programa: string;
};

// --- UTILITÁRIOS ---
function generateTraceId(): string {
  return crypto.randomUUID();
}

function logStructured(traceId: string, event: 'start' | 'ok' | 'error', data: Record<string, unknown>, ms?: number) {
  const log = {
    traceId,
    event,
    timestamp: new Date().toISOString(),
    ms,
    ...data,
  };
  console.log(JSON.stringify(log));
}

// --- HANDLER PRINCIPAL ---
Deno.serve(async (req) => {
  const traceId = generateTraceId();
  const startTime = Date.now();

  logStructured(traceId, 'start', { function: 'check-federal-eligibility' });

  try {
    // 1. Validar entrada com Zod (Lei I)
    let body;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId },
      });
    }

    const parsed = InputSchema.safeParse(body);
    if (!parsed.success) {
      logStructured(traceId, 'error', { error: parsed.error.errors }, Date.now() - startTime);
      return new Response(JSON.stringify({ error: parsed.error.errors }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId },
      });
    }

    const { municipio_id } = parsed.data;

    // 2. Criar cliente Supabase
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 3. Executar as 9 verificações
    const checks: FederalCheck[] = [];

    // CHECK 1: Censo Escolar atualizado
    const { data: schools } = await supabase
      .from('schools')
      .select('id, name, census_updated_at')
      .eq('id', municipio_id)
      .single();

    const anoAtual = new Date().getFullYear();
    const anoAnterior = new Date(anoAtual - 1, 0, 1);
    const censoAtualizado = schools?.census_updated_at 
      ? new Date(schools.census_updated_at) > anoAnterior 
      : false;

    checks.push({
      code: 'CENSO',
      descricao: 'Censo Escolar atualizado (últimos 12 meses)',
      status: censoAtualizado ? 'ELEGIVEL' : 'BLOQUEADO',
      detalhe: censoAtualizado 
        ? `Última atualização: ${schools?.census_updated_at || 'N/A'}`
        : 'Censo não atualizado no último ano. Atualize via INEP/Educacenso.',
      programa: 'PNATE',
    });

    // CHECK 2: SIOPE — MDE >= 25%
    const { data: financialRecords } = await supabase
      .from('financial_records')
      .select('mde_value, receita_total')
      .eq('school_id', municipio_id)
      .eq('academic_year', anoAtual)
      .maybeSingle();

    const mdePct = financialRecords?.mde_value && financialRecords?.receita_total
      ? (financialRecords.mde_value / financialRecords.receita_total) * 100
      : 0;
    const mdeOk = mdePct >= 25;

    checks.push({
      code: 'SIOPE',
      descricao: 'Aplicação mínima de 25% da receita em MDE (SIOPE)',
      status: mdeOk ? 'ELEGIVEL' : mdePct >= 20 ? 'PARCIAL' : 'BLOQUEADO',
      detalhe: mdeOk 
        ? `MDE: ${mdePct.toFixed(1)}% (mínimo 25%)`
        : `MDE: ${mdePct.toFixed(1)}% — abaixo do mínimo de 25%. Risco de bloqueio FUNDEB.`,
      programa: 'FUNDEB',
    });

    // CHECK 3: PNAE — Agricultura Familiar >= 30%
    const { data: mealInventory } = await supabase
      .from('meal_inventory')
      .select('total_compras, compras_af')
      .eq('school_id', municipio_id)
      .eq('year', anoAtual)
      .maybeSingle();

    const afPct = mealInventory?.total_compras && mealInventory.total_compras > 0
      ? (mealInventory.compras_af / mealInventory.total_compras) * 100
      : 0;
    const afOk = afPct >= 30;

    checks.push({
      code: 'AF30',
      descricao: 'Compra mínima de 30% da agricultura familiar (PNAE)',
      status: afOk ? 'ELEGIVEL' : afPct >= 20 ? 'PARCIAL' : 'BLOQUEADO',
      detalhe: afOk 
        ? `Agricultura Familiar: ${afPct.toFixed(1)}% (mínimo 30%)`
        : `Agricultura Familiar: ${afPct.toFixed(1)}% — abaixo de 30%. Risco de glosa PNAE.`,
      programa: 'PNAE',
    });

    // CHECK 4: CAC ativo com reunião < 90 dias
    const { data: cacConselho } = await supabase
      .from('conselhos')
      .select('id, status, ultima_reuniao')
      .eq('tipo', 'CAC')
      .eq('municipio_id', municipio_id)
      .maybeSingle();

    const cacAtivo = cacConselho?.status === 'ativo';
    const cacReuniaoRecente = cacConselho?.ultima_reuniao
      ? (Date.now() - new Date(cacConselho.ultima_reuniao).getTime()) < 90 * 24 * 60 * 60 * 1000
      : false;

    checks.push({
      code: 'CAC',
      descricao: 'CAC ativo com reunião realizada nos últimos 90 dias',
      status: cacAtivo && cacReuniaoRecente ? 'ELEGIVEL' : cacAtivo ? 'PARCIAL' : 'BLOQUEADO',
      detalhe: !cacAtivo 
        ? 'CAC inativo. Regularize a composição do conselho.'
        : !cacReuniaoRecente 
          ? `Última reunião: ${cacConselho?.ultima_reuniao || 'N/A'}. Realize reunião em até 90 dias.`
          : 'CAC em conformidade.',
      programa: 'PNATE',
    });

    // CHECK 5: SETE — Alunos rurais georreferenciados
    const { count: alunosRuraisGeo } = await supabase
      .from('transport_students')
      .select('*', { count: 'exact', head: true })
      .eq('municipio_id', municipio_id)
      .eq('zona', 'rural')
      .not('gps_lat', 'is', null);

    checks.push({
      code: 'SETE_GEO',
      descricao: 'Alunos rurais georreferenciados (GPS) para PNATE',
      status: (alunosRuraisGeo ?? 0) > 0 ? 'ELEGIVEL' : 'BLOQUEADO',
      detalhe: (alunosRuraisGeo ?? 0) > 0 
        ? `${alunosRuraisGeo} alunos rurais com GPS cadastrado`
        : 'Nenhum aluno rural com georreferenciamento. Cadastre lat/lng dos alunos.',
      programa: 'PNATE',
    });

    // CHECK 6: UEx ativo por escola
    const { count: uexAtivos } = await supabase
      .from('conselhos')
      .select('*', { count: 'exact', head: true })
      .eq('tipo', 'UEx')
      .eq('status', 'ativo')
      .eq('municipio_id', municipio_id);

    checks.push({
      code: 'UEX',
      descricao: 'Conselho UEx ativo por escola (PDDE)',
      status: (uexAtivos ?? 0) > 0 ? 'ELEGIVEL' : 'BLOQUEADO',
      detalhe: (uexAtivos ?? 0) > 0 
        ? `${uexAtivos} UEx ativos`
        : 'Nenhuma UEx ativa. Cadastre conselhos escolares para PDDE.',
      programa: 'PDDE',
    });

    // CHECK 7: SIGPC aprovada no ano atual
    const { data: sigpcData } = await supabase
      .from('schools')
      .select('sigpc_status, sigpc_approved_at')
      .eq('id', municipio_id)
      .maybeSingle();

    const sigpcOk = sigpcData?.sigpc_status === 'aprovada' && sigpcData.sigpc_approved_at
      ? new Date(sigpcData.sigpc_approved_at).getFullYear() === anoAtual
      : false;

    checks.push({
      code: 'SIGPC',
      descricao: 'Prestação de Contas SIGPC aprovada no ano atual',
      status: sigpcOk ? 'ELEGIVEL' : sigpcData?.sigpc_status === 'em_analise' ? 'PARCIAL' : 'BLOQUEADO',
      detalhe: sigpcOk 
        ? `SIGPC aprovada em ${sigpcData?.sigpc_approved_at}`
        : `Status SIGPC: ${sigpcData?.sigpc_status || 'não iniciada'}. Envie a prestação de contas.`,
      programa: 'PDDE',
    });

    // CHECK 8: PAR Diagnóstico atualizado (< 365 dias)
    const { data: parData } = await supabase
      .from('schools')
      .select('par_diagnostico_updated_at')
      .eq('id', municipio_id)
      .maybeSingle();

    const parOk = parData?.par_diagnostico_updated_at
      ? (Date.now() - new Date(parData.par_diagnostico_updated_at).getTime()) < 365 * 24 * 60 * 60 * 1000
      : false;

    checks.push({
      code: 'PAR',
      descricao: 'PAR (Plano de Ações Articuladas) diagnóstico atualizado (< 365 dias)',
      status: parOk ? 'ELEGIVEL' : 'BLOQUEADO',
      detalhe: parOk 
        ? `PAR atualizado em ${parData?.par_diagnostico_updated_at}`
        : 'PAR desatualizado. Atualize o diagnóstico no SIMEC.',
      programa: 'PAR',
    });

    // CHECK 9: LGPD Compliance — RIPD publicado
    const { data: lgpdData } = await supabase
      .from('lgpd_compliance')
      .select('ripd_status')
      .eq('municipio_id', municipio_id)
      .maybeSingle();

    const lgpdOk = lgpdData?.ripd_status === 'publicado';

    checks.push({
      code: 'LGPD',
      descricao: 'LGPD Compliance — RIPD (Relatório de Impacto) publicado',
      status: lgpdOk ? 'ELEGIVEL' : 'BLOQUEADO',
      detalhe: lgpdOk 
        ? 'RIPD publicado e em conformidade'
        : `RIPD status: ${lgpdData?.ripd_status || 'não iniciado'}. Publique o Relatório de Impacto.`,
      programa: 'ALL',
    });

    // 4. Calcular métricas
    const elegiveis = checks.filter(c => c.status === 'ELEGIVEL').length;
    const parciais = checks.filter(c => c.status === 'PARCIAL').length;
    const bloqueados = checks.filter(c => c.status === 'BLOQUEADO').length;
    const total = checks.length;

    const scoreMaturidade = Math.round((elegiveis / total) * 100);

    // Estimativa simplificada de recursos
    const valorElegivel = elegiveis * 50000; // R$ 50k por check elegível (estimativa)
    const valorBloqueado = bloqueados * 50000;

    // 5. Salvar no banco
    const now = new Date().toISOString();
    for (const check of checks) {
      await supabase.from('federal_eligibility_checks').upsert({
        municipio_id,
        programa: check.programa,
        check_code: check.code,
        check_description: check.descricao,
        status: check.status,
        detalhe: check.detalhe,
        valor_elegivel_reais: check.status === 'ELEGIVEL' ? 50000 : 0,
        valor_bloqueado_reais: check.status === 'BLOQUEADO' ? 50000 : 0,
        data_ultima_verificacao: now,
        updated_at: now,
      }, { onConflict: 'municipio_id,programa,check_code' });
    }

    // Salvar snapshot no histórico
    await supabase.from('federal_eligibility_history').insert({
      municipio_id,
      snapshot_date: new Date().toISOString().split('T')[0],
      score_maturidade: scoreMaturidade,
      total_elegivel_reais: valorElegivel,
      total_bloqueado_reais: valorBloqueado,
      checks_elegiveis: elegiveis,
      checks_parciais: parciais,
      checks_bloqueados: bloqueados,
    });

    const ms = Date.now() - startTime;
    logStructured(traceId, 'ok', { checks: total, score: scoreMaturidade }, ms);

    return new Response(JSON.stringify({
      traceId,
      checks,
      resumo: {
        total_checks: total,
        elegiveis,
        parciais,
        bloqueados,
        score_maturidade: scoreMaturidade,
        total_elegivel_reais: valorElegivel,
        total_bloqueado_reais: valorBloqueado,
      },
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId },
    });

  } catch (error) {
    const ms = Date.now() - startTime;
    logStructured(traceId, 'error', { error: error instanceof Error ? error.message : String(error) }, ms);

    return new Response(JSON.stringify({
      error: 'Internal server error',
      traceId,
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId },
    });
  }
});
