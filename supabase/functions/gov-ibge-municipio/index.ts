import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { 
  corsHeaders, 
  jsonResponse, 
  errorResponse, 
  validateAuth 
} from "../_shared/response.ts";

/**
 * SIG Escolar V.2.0 - EF-7: IBGE Município
 * Busca perfil socioeconômico do município via IBGE
 */

const requestSchema = z.object({
  municipio_ibge: z.string().length(7),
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

    const { municipio_ibge } = result.data;

    // 1. Dados Básicos do Município
    const ibgeLocalidadeUrl = `https://servicodados.ibge.gov.br/api/v1/localidades/municipios/${municipio_ibge}`;
    const locRes = await fetch(ibgeLocalidadeUrl);
    const localidade = locRes.ok ? await locRes.json() : null;

    // 2. Indicadores (População, PIB, etc)
    // Usamos o serviço de indicadores do IBGE
    const ibgeIndUrl = `https://servicodados.ibge.gov.br/api/v1/pesquisas/indicadores/29171|30255|47001/resultados/${municipio_ibge}`;
    const indRes = await fetch(ibgeIndUrl);
    const indicadores = indRes.ok ? await indRes.json() : [];

    return jsonResponse({
      success: true,
      traceId,
      profile: {
        nome: localidade?.nome,
        estado: localidade?.microrregiao?.mesorregiao?.UF?.nome,
        indicadores: indicadores.map((i: any) => ({
          id: i.id,
          nome: i.indicador,
          valor: i.res?.[0]?.res?.["2022"] || i.res?.[0]?.res?.["2021"] // Fallback to latest year
        }))
      }
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro IBGE:`, err.message);
    return errorResponse(err.message, 500);
  }
});
