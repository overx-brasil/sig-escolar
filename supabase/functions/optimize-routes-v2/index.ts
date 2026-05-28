// ============================================================================
// EDGE FUNCTION: optimize-routes-v2
// ============================================================================
// Calcula rotas reais usando OSRM e salva polyline + km + tempo
// ============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

const InputSchema = z.object({
  route_id: z.string().uuid(),
  coordinates: z.array(z.tuple([z.number(), z.number()])), // [lng, lat]
});

Deno.serve(async (req) => {
  const traceId = crypto.randomUUID();
  try {
    let body;
    try { body = await req.json(); } catch { throw new Error('Invalid JSON'); }
    const parsed = InputSchema.safeParse(body);
    if (!parsed.success) throw new Error('Validation failed');

    const { route_id, coordinates } = parsed.data;
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // 1. Chamar OSRM
    // Formato: http://router.project-osrm.org/route/v1/driving/{coordinates}?overview=full&geometries=geojson
    const coordsStr = coordinates.map(c => c.join(',')).join(';');
    const osrmUrl = `http://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson`;
    
    const response = await fetch(osrmUrl);
    if (!response.ok) throw new Error('OSRM request failed');
    const osrmData = await response.json();

    if (osrmData.code !== 'Ok' || !osrmData.routes || osrmData.routes.length === 0) {
      throw new Error('No route found by OSRM');
    }

    const route = osrmData.routes[0];
    const polyline = route.geometry;
    const kmTotal = (route.distance / 1000); // metros para km
    const tempoEstimado = Math.round(route.duration / 60); // segundos para min

    // 2. Salvar no Banco
    const { error } = await supabase.from('transport_routes').update({
      polyline_geojson: polyline,
      km_total: kmTotal,
      tempo_estimado: tempoEstimado,
    }).eq('id', route_id);

    if (error) throw error;

    return new Response(JSON.stringify({
      success: true,
      km_total: kmTotal,
      tempo_estimado: tempoEstimado,
      polyline: polyline,
    }), { status: 200, headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId } });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json', 'X-Trace-Id': traceId } });
  }
});
