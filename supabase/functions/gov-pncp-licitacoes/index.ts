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
 * SIG Escolar V.2.0 - EF-2: PNCP Licitações Sync
 * Sincroniza editais e contratações do Portal Nacional de Contratações Públicas
 */

const requestSchema = z.object({
  municipio_ibge: z.string().length(7),
  data_inicial: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  data_final: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const traceId = crypto.randomUUID();
  console.log(`[${traceId}] Iniciando busca PNCP...`);

  try {
    const { error: authError } = await validateAuth(req);
    if (authError) return authError;

    const supabase = createServiceClient();

    const body = await req.json();
    const result = requestSchema.safeParse(body);
    
    if (!result.success) {
      return errorResponse("Parâmetros inválidos", 400);
    }

    const { municipio_ibge, data_inicial, data_final } = result.data;
    const dIni = data_inicial || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]; // Last 30 days
    const dFim = data_final || new Date().toISOString().split("T")[0];

    // PNCP API Consulta
    // Exemplo: https://pncp.gov.br/api/consulta/v1/contratacoes?dataInicial=20240101&dataFinal=20240131&municipioIbge=2312403
    const pncpUrl = `https://pncp.gov.br/api/consulta/v1/contratacoes?dataInicial=${dIni.replace(/-/g, "")}&dataFinal=${dFim.replace(/-/g, "")}&codigoMunicipioIbe=${municipio_ibge}&pagina=1`;
    
    console.log(`[${traceId}] Chamando PNCP: ${pncpUrl}`);
    const startCall = performance.now();
    const response = await fetch(pncpUrl);
    const latency = Math.round(performance.now() - startCall);

    if (!response.ok) {
      throw new Error(`Erro PNCP: ${response.status}`);
    }

    const data = await response.json();
    const contratações = data.data || [];

    console.log(`[${traceId}] Encontradas ${contratações.length} contratações.`);

    // Persistência
    for (const c of contratações) {
      const { error: upsertError } = await supabase
        .from("pncp_licitacoes")
        .upsert({
          numero_controle: c.numeroControlePNCP,
          objeto: c.objetoContratacao,
          valor_estimado: c.valorEstimado,
          data_publicacao: c.dataPublicacaoPncp?.split("T")[0],
          link_edital: `https://pncp.gov.br/app/editais/${c.orgaoEntidade.cnpj}/${c.anoCompra}/${c.sequencialCompra}`,
          municipio_ibge
        }, { onConflict: "numero_controle" });

      if (upsertError) console.error(`[${traceId}] Erro ao salvar licitação ${c.numeroControlePNCP}:`, upsertError);
    }

    await supabase.from("api_health_monitor").insert({
      api_name: "PNCP",
      status: "UP",
      latency_ms: latency,
      last_check: new Date().toISOString()
    });

    return jsonResponse({
      success: true,
      traceId,
      found: contratações.length
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro PNCP:`, err.message);
    return errorResponse(err.message, 500);
  }
});
