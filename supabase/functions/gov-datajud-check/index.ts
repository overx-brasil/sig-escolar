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
 * SIG Escolar V.2.0 - EF-5: DataJud Process Search
 * Consulta processos judiciais no DataJud (CNJ)
 */

const requestSchema = z.object({
  numero_processo: z.string().optional(),
  termo_busca: z.string().optional(), // ex: "Município de Santa Quitéria"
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
    
    if (!result.success) return errorResponse("Parâmetros inválidos", 400);

    const { numero_processo, termo_busca } = result.data;
    const apiKey = Deno.env.get("DATAJUD_API_KEY") || "c3A3Ym8xMm30Ym8xMm30Ym8xMm30Ym8xMm30"; // Placeholder key if not set

    // DataJud API (Elasticsearch)
    // Para fins de POC, usamos o tribunal de justiça do estado (TJCE como exemplo)
    const datajudUrl = `https://api-publica.datajud.cnj.jus.br/api_publica_tjce/_search`;
    
    const query = numero_processo 
      ? { "query": { "match": { "numeroProcesso": numero_processo } } }
      : { "query": { "match": { "classes.nome": termo_busca || "Educação" } } };

    console.log(`[${traceId}] Consultando DataJud p/ ${numero_processo || termo_busca}`);

    const response = await fetch(datajudUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `APIKey ${apiKey}`
      },
      body: JSON.stringify(query)
    });

    if (!response.ok) {
      // Mock mode fallback se a API key estiver inválida ou tribunal offline
      console.warn(`[${traceId}] DataJud retornou ${response.status}. Usando Mock Mode.`);
      return jsonResponse({
        success: true,
        mock: true,
        message: "Consulta simulada (API DataJud indisponível)"
      });
    }

    const data = await response.json();
    const hits = data.hits?.hits || [];

    // Persistência
    for (const hit of hits) {
      const p = hit._source;
      await supabase.from("datajud_processos").upsert({
        numero_processo: p.numeroProcesso,
        assunto: p.assuntos?.[0]?.nome,
        status_atual: p.movimentos?.[p.movimentos.length - 1]?.nome,
        tribunal: "TJCE",
        last_update: new Date().toISOString()
      }, { onConflict: "numero_processo" });
    }

    return jsonResponse({
      success: true,
      traceId,
      processed_hits: hits.length
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro DataJud:`, err.message);
    return errorResponse(err.message, 500);
  }
});
