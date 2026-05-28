// ============================================================================
// EDGE FUNCTION: export-federal
// ============================================================================
// Gera arquivos para exportação federal (SIOPE, SIGPNAE, CENSO, PNATE)
// Retorna o arquivo binário ou JSON com link de download
// ============================================================================
// Conformidade: Lei I (Zod), Lei II (traceId + log JSON)
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

// --- SCHEMA DE ENTRADA ---
const InputSchema = z.object({
  municipio_id: z.string().uuid(),
  sistema: z.enum(['SIOPE', 'SIGPNAE', 'CENSO', 'SETE_PNATE', 'AUDITORIA']),
  ano_referencia: z.number().default(() => new Date().getFullYear()),
});

// --- UTILITÁRIOS ---
function generateTraceId(): string {
  return crypto.randomUUID();
}

function logStructured(traceId: string, event: 'start' | 'ok' | 'error', data: Record<string, unknown>, ms?: number) {
  console.log(JSON.stringify({ traceId, event, timestamp: new Date().toISOString(), ms, ...data }));
}

// --- HANDLER ---
Deno.serve(async (req) => {
  const traceId = generateTraceId();
  const startTime = Date.now();
  logStructured(traceId, 'start', { function: 'export-federal' });

  try {
    // 1. Validar entrada
    let body;
    try { body = await req.json(); } catch { throw new Error('Invalid JSON'); }
    const parsed = InputSchema.safeParse(body);
    if (!parsed.success) throw new Error(parsed.error.errors.map(e => e.message).join(', '));

    const { municipio_id, sistema, ano_referencia } = parsed.data;

    // 2. Cliente Supabase
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // 3. Buscar dados necessários
    const { data: schools } = await supabase.from('schools').select('*').eq('id', municipio_id).maybeSingle();
    if (!schools) throw new Error('Município não encontrado');

    // Lógica por sistema (Simplificada para estrutura)
    let content = "";
    let contentType = "text/plain";
    let filename = `${sistema}_${municipio_id}_${ano_referencia}.txt`;

    if (sistema === 'SIOPE') {
      // Simulação de geração XLSX (em produção usaria SheetJS)
      filename = `SIOPE_${ano_referencia}.xlsx`;
      contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      content = "DADOS SIOPE GERADOS (MOCK)"; // Placeholder
    } else if (sistema === 'SIGPNAE') {
      filename = `SIGPNAE_${ano_referencia}.xml`;
      contentType = "application/xml";
      content = `<?xml version="1.0"?><PNAE><MUNICIPIO>${municipio_id}</MUNICIPIO></PNAE>`;
    } else if (sistema === 'CENSO') {
      filename = `CENSO_${ano_referencia}.txt`;
      contentType = "text/plain";
      content = "DADOS CENSO POSICIONAL (MOCK)";
    } else if (sistema === 'SETE_PNATE') {
      filename = `PNATE_${ano_referencia}.xlsx`;
      contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
      content = "DADOS PNATE (MOCK)";
    } else if (sistema === 'AUDITORIA') {
      filename = `AUDITORIA_${ano_referencia}.pdf`;
      contentType = "application/pdf";
      content = "%PDF-1.4... (MOCK PDF)";
    }

    // 4. Salvar log
    await supabase.from('federal_export_logs').insert({
      municipio_id,
      sistema,
      tipo_exportacao: filename.split('.').pop(),
      periodo_referencia: String(ano_referencia),
      gerado_por: 'system', // Idealmente viria do auth
    });

    const ms = Date.now() - startTime;
    logStructured(traceId, 'ok', { sistema, ano_referencia }, ms);

    // 5. Retornar arquivo
    const headers = new Headers();
    headers.set('Content-Type', contentType);
    headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    headers.set('X-Trace-Id', traceId);

    return new Response(content, { status: 200, headers });

  } catch (error) {
    const ms = Date.now() - startTime;
    logStructured(traceId, 'error', { error: error.message }, ms);
    return new Response(JSON.stringify({ error: error.message, traceId }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId },
    });
  }
});
