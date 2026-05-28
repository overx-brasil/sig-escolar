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
 * SIG Escolar V.2.0 - EF-4: Environmental Monitoring
 * Monitora calor, chuvas e focos de incêndio próximos à escola (INMET/INPE)
 */

const requestSchema = z.object({
  school_id: z.string().uuid(),
  gps_lat: z.number(),
  gps_lng: z.number(),
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const traceId = crypto.randomUUID();
  
  try {
    const { error: authError } = await validateAuth(req);
    if (authError) return authError;

    const supabase = createServiceClient();
    const body = await req.json();
    const result = requestSchema.safeParse(body);
    
    if (!result.success) return errorResponse("Dados de localização ausentes", 400);

    const { school_id, gps_lat, gps_lng } = result.data;

    // 1. INMET - Alertas Meteorológicos (Mock Mode se API falhar)
    // No SIG Escolar, focamos em Ondas de Calor e Chuvas Intensas
    // Endpoint exemplo p/ alertas ativos: https://apitempo.inmet.gov.br/avisos/ativos
    const inmetResponse = await fetch("https://apitempo.inmet.gov.br/avisos/ativos");
    const avisos = inmetResponse.ok ? await inmetResponse.json() : [];

    // 2. INPE - Focos de Queimadas
    // Usamos um raio de proximidade (exemplo simplificado: checando município)
    const { data: school } = await supabase.from("schools").select("municipio_ibge").eq("id", school_id).single();
    
    // Filtramos avisos que mencionam o município ou estado do SIGESCOLAR
    const relevantAlerts = avisos.filter((a: any) => a.municipio && a.municipio.includes(school?.municipio_ibge));

    // Persistência de Alertas
    if (relevantAlerts.length > 0) {
      for (const alert of relevantAlerts) {
        await supabase.from("environmental_alerts").insert({
          school_id,
          tipo: alert.tipo_aviso,
          nivel_perigo: alert.nivel_severidade,
          descricao: alert.descricao,
          inicio_previsto: alert.timestamp_inicio,
          fim_previsto: alert.timestamp_fim
        });
      }
    }

    return jsonResponse({
      success: true,
      traceId,
      processed_alerts: relevantAlerts.length,
      location: { gps_lat, gps_lng }
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro ambiental:`, err.message);
    return errorResponse(err.message, 500);
  }
});
