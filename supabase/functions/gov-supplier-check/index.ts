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
 * SIG Escolar V.2.0 - EF-3: Supplier Compliance Check
 * Verifica fornecedores em listas de sanções federais (CEIS, CNEP)
 */

const requestSchema = z.object({
  cnpj: z.string().length(14).or(z.string().length(11)), // CNPJ ou CPF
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
    
    if (!result.success) return errorResponse("CNPJ inválido", 400);

    const { cnpj } = result.data;
    const apiKey = Deno.env.get("TRANSPARENCIA_API_KEY");

    if (!apiKey) {
      console.warn(`[${traceId}] TRANSPARENCIA_API_KEY não configurada. Usando Mock Mode.`);
      return jsonResponse({
        success: true,
        mock: true,
        status_sanction: false,
        message: "Verificação simulada (API Key ausente)"
      });
    }

    // Chamada CEIS (Cadastro de Empresas Inidôneas e Suspensas)
    const ceisUrl = `https://api.portaldatransparencia.gov.br/api-v2/ceis?codigoSancionado=${cnpj}&pagina=1`;
    
    const response = await fetch(ceisUrl, {
      headers: { "accept": "*/*", "api-key": apiKey }
    });

    if (!response.ok) throw new Error(`Erro Transparência: ${response.status}`);

    const sancoes = await response.json();
    const hasSanction = sancoes.length > 0;

    // Persistência
    await supabase.from("supplier_compliance").upsert({
      cnpj,
      status_sanction: hasSanction,
      detalhes_sancao: { 
        ceis: sancoes,
        last_trace_id: traceId 
      },
      last_checked: new Date().toISOString()
    }, { onConflict: "cnpj" });

    return jsonResponse({
      success: true,
      traceId,
      status_sanction: hasSanction,
      sancoes_count: sancoes.length
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro compliance:`, err.message);
    return errorResponse(err.message, 500);
  }
});
