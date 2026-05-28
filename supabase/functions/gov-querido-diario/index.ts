import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { 
  corsHeaders, 
  jsonResponse, 
  errorResponse, 
  validateAuth 
} from "../_shared/response.ts";

/**
 * SIG Escolar V.2.0 - EF-8: Querido Diário Integrator
 * Busca menções ao município/escola em Diários Oficiais via Querido Diário (OKBR)
 */

const requestSchema = z.object({
  municipio_ibge: z.string().length(7),
  keyword: z.string().optional().default("escola"),
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const traceId = crypto.randomUUID();
  
  try {
    const { error: authError } = await validateAuth(req);
    if (authError) return authError;

    const body = await req.json();
    const result = requestSchema.safeParse(body);
    if (!result.success) return errorResponse("Município inválido", 400);

    const { municipio_ibge, keyword } = result.data;

    // Querido Diário API
    // Exemplo: https://queridodiario.ok.org.br/api/gazettes?territory_id=2312403&quer=merenda
    const qdUrl = `https://queridodiario.ok.org.br/api/gazettes?territory_id=${municipio_ibge}&quer=${encodeURIComponent(keyword)}`;
    
    const response = await fetch(qdUrl);
    
    if (!response.ok) {
       console.warn(`[${traceId}] Querido Diário retornou ${response.status}. Usando Mock Mode.`);
       return jsonResponse({
         success: true,
         mock: true,
         message: "Nenhuma menção recente encontrada ou API indisponível"
       });
    }

    const data = await response.json();
    const gazettes = data.gazettes || [];

    return jsonResponse({
      success: true,
      traceId,
      mentions_count: gazettes.length,
      gazettes: gazettes.slice(0, 5).map((g: any) => ({
        date: g.date,
        url: g.url,
        excerpt: g.excerpt,
        is_official: g.is_official
      }))
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro Querido Diário:`, err.message);
    return errorResponse(err.message, 500);
  }
});
