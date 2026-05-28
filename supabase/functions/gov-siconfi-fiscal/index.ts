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
 * SIG Escolar V.2.0 - EF-1: SICONFI Fiscal Sync
 * Sincroniza dados do RREO (Relatório Resumido da Execução Orçamentária)
 */

const requestSchema = z.object({
  exercicio: z.number().int().min(2020).max(2030),
  municipio_ibge: z.string().length(7),
  anexo: z.string().optional().default("Anexo 01"),
});

serve(async (req) => {
  // 1. Preflight
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const traceId = crypto.randomUUID();
  console.log(`[${traceId}] Iniciando sincronização SICONFI...`);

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

    const { exercicio, municipio_ibge, anexo } = result.data;

    // 4. Federal API Call (SICONFI)
    // Documentação: https://apidatalake.tesouro.gov.br/docs/siconfi/
    const siconfiUrl = `https://apidatalake.tesouro.gov.br/ords/siconfi/tt/rreo?anexo=${anexo}&exercicio=${exercicio}&id_ente=${municipio_ibge}`;
    
    console.log(`[${traceId}] Chamando SICONFI: ${siconfiUrl}`);
    const startCall = performance.now();
    
    const response = await fetch(siconfiUrl);
    const latency = Math.round(performance.now() - startCall);

    if (!response.ok) {
      throw new Error(`Erro na API SICONFI: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const items = data.items || [];

    // 5. Transform & Persist
    console.log(`[${traceId}] Processando ${items.length} itens do SICONFI...`);
    
    // Agregamos o valor total do anexo para este exercício (exemplo simplificado)
    const valorTotal = items.reduce((acc: number, item: any) => acc + (parseFloat(item.valor) || 0), 0);

    const { error: dbError } = await supabase
      .from("siconfi_dados")
      .upsert({
        municipio_ibge,
        exercicio,
        anexo,
        valor: valorTotal,
        metadados: { 
          source: "SICONFI_API",
          items_count: items.length,
          traceId,
          raw_sample: items.slice(0, 3) 
        },
        last_sync: new Date().toISOString()
      }, { onConflict: "municipio_ibge,exercicio,anexo" });

    if (dbError) throw dbError;

    // 6. Log API Health & Cache logic (opcional)
    await supabase.from("api_health_monitor").insert({
      api_name: "SICONFI",
      status: "UP",
      latency_ms: latency,
      last_check: new Date().toISOString()
    });

    console.log(`[${traceId}] Sincronização SICONFI concluída com sucesso.`);

    return jsonResponse({
      success: true,
      traceId,
      message: "Dados sincronizados com sucesso",
      items_count: items.length,
      total_valor: valorTotal
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro crítico:`, err.message);
    
    // Log Error Health
    const supabase = createServiceClient();
    await supabase.from("api_health_monitor").insert({
      api_name: "SICONFI",
      status: "DEGRADED",
      error_log: err.message,
      last_check: new Date().toISOString()
    });

    return errorResponse(err.message, 500);
  }
});
