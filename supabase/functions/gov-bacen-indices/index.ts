import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { 
  corsHeaders, 
  jsonResponse, 
  errorResponse, 
  validateAuth 
} from "../_shared/response.ts";

/**
 * SIG Escolar V.2.0 - EF-6: BACEN Economic Indices
 * Busca IPCA e SELIC via API do Banco Central (SGS)
 */

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const traceId = crypto.randomUUID();
  
  try {
    const { error: authError } = await validateAuth(req);
    if (authError) return authError;

    // SGS BCB: 433 (IPCA mensal), 11 (SELIC diária/acumulada)
    const [ipcaRes, selicRes] = await Promise.all([
      fetch("https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados/ultimos/1?formato=json"),
      fetch("https://api.bcb.gov.br/dados/serie/bcdata.sgs.11/dados/ultimos/1?formato=json")
    ]);

    const ipca = ipcaRes.ok ? (await ipcaRes.json())[0] : null;
    const selic = selicRes.ok ? (await selicRes.json())[0] : null;

    return jsonResponse({
      success: true,
      traceId,
      indices: {
        ipca: { valor: ipca?.valor, data: ipca?.data, fonte: "BCB/SGS 433" },
        selic: { valor: selic?.valor, data: selic?.data, fonte: "BCB/SGS 11" }
      }
    });

  } catch (err: any) {
    console.error(`[${traceId}] Erro Bacen:`, err.message);
    return errorResponse(err.message, 500);
  }
});
