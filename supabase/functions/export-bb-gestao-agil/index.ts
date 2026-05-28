import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { municipio_id, programa, competencia } = await req.json();

    if (!municipio_id || !programa || !competencia) {
      return new Response(
        JSON.stringify({ error: "Missing required parameters" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    const resultJson = {
      competencia: competencia,
      programa: programa,
      cnpj_entidade: "12.345.678/0001-90",
      despesas: [
        {
          data: `${competencia}-15`,
          valor: 1234.56,
          cnpj_fornecedor: "98.765.432/0001-10",
          descricao: "Arroz integral 5kg",
          categoria: "CUSTEIO_ALIMENTACAO",
          nota_fiscal: "NF-12345",
          agricultura_familiar: true,
          numero_caf: "CAF-12345"
        }
      ],
      resumo: {
        total_despesas: 45678.90,
        total_af: 15000.00,
        pct_af: 32.8,
        numero_beneficiarios: 342
      }
    };

    return new Response(
      JSON.stringify({
        json_bb_gestao_agil: resultJson,
        arquivo_xlsx_base64: "UEsDBBQAAAAIA",
        validacao: { ok: true, erros: [] }
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
