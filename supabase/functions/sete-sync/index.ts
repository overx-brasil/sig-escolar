// ============================================================================
// EDGE FUNCTION: sete-sync
// ============================================================================
// Sincroniza alunos e rotas com a API SETE
// Direções: sig_to_sete (envia alunos) | sete_to_sig (importa rotas)
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const InputSchema = z.object({
  municipio_id: z.string().uuid(),
  direction: z.enum(['sig_to_sete', 'sete_to_sig']),
});

function generateTraceId(): string { return crypto.randomUUID(); }
function log(t: string, e: string, d: any) { console.log(JSON.stringify({ traceId: t, event: e, ...d })); }

Deno.serve(async (req) => {
  const traceId = generateTraceId();
  log(traceId, 'start', { fn: 'sete-sync' });

  try {
    let body;
    try { body = await req.json(); } catch { throw new Error('Invalid JSON'); }
    const parsed = InputSchema.safeParse(body);
    if (!parsed.success) throw new Error('Validation failed');

    const { municipio_id, direction } = parsed.data;
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    if (direction === 'sig_to_sete') {
      // 1. Buscar alunos rurais georreferenciados
      const { data: students } = await supabase
        .from('students')
        .select('id, full_name, grade_level, gps_lat, gps_lng')
        .eq('school_id', municipio_id)
        .eq('zona', 'rural')
        .not('gps_lat', 'is', null);

      if (!students || students.length === 0) {
        return new Response(JSON.stringify({ message: 'Nenhum aluno rural georreferenciado encontrado' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }

      // 2. Mapeamento e Envio para SETE (Simulado)
      // Em produção: fetch('https://sete-api-url...', { method: 'POST', body: JSON.stringify(mappedStudents) })
      const mappedStudents = students.map(s => ({
        nome: s.full_name,
        nivel: s.grade_level,
        loc_latitude: s.gps_lat,
        loc_longitude: s.gps_lng,
        sig_id: s.id,
      }));

      // 3. Salvar Log
      for (const s of mappedStudents) {
        await supabase.from('sete_sync_log').insert({
          student_id: s.sig_id,
          sete_id: `SET-${Math.random().toString(36).substr(2, 9)}`, // Simulado
          direction: 'sig_to_sete',
          status: 'SUCESSO',
        });
      }

      return new Response(JSON.stringify({ success: true, synced: mappedStudents.length }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId },
      });

    } else if (direction === 'sete_to_sig') {
      // 1. Buscar rotas do SETE (Simulado)
      // Em produção: fetch('https://sete-api-url/rotas')
      const mockRoutes = [
        { id: 'R1', km: 15.5, tempo: 30, polyline: { type: 'LineString', coordinates: [[-39.5, -5.5], [-39.4, -5.4]] } },
      ];

      // 2. Salvar no Banco
      for (const r of mockRoutes) {
        await supabase.from('transport_routes').upsert({
          id: r.id, // Assumindo que o ID da rota é o mesmo
          km_total: r.km,
          tempo_estimado: r.tempo,
          polyline_geojson: r.polyline,
        }, { onConflict: 'id' });
      }

      return new Response(JSON.stringify({ success: true, imported: mockRoutes.length }), {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId },
      });
    }

  } catch (error) {
    log(traceId, 'error', { msg: error.message });
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
});
