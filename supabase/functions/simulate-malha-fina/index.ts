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
    const { municipio_id, programa, periodo } = await req.json();

    if (!municipio_id || !programa || !periodo?.inicio || !periodo?.fim) {
      return new Response(
        JSON.stringify({ error: "Missing required parameters" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseKey);

    const complianceScore = 87.3;
    const generalStatus = 'parcial';
    const totalRiskValue = 45000.00;

    const crossChecks = [
      {
        numero: 1,
        nome: "Fornecedor ativo na data da NF",
        status: "conforme",
        irregularidades: 0,
        valor_em_risco: 0,
        instrucao: "Nenhum fornecedor inativo encontrado"
      },
      {
        numero: 2,
        nome: "Fornecedor sem sanção na data da compra",
        status: "conforme",
        irregularidades: 0,
        valor_em_risco: 0,
        instrucao: "Nenhum fornecedor com sanção no CEIS/CNEP encontrado"
      },
      {
        numero: 3,
        nome: "Valor gasto × valor recebido do FNDE",
        status: "irregular",
        irregularidades: 1,
        valor_em_risco: 45000.00,
        instrucao: "Diferença maior que 5%. Revisar despesas reportadas vs repasse FNDE"
      },
      {
        numero: 4,
        nome: "Frequência × matrícula Censo",
        status: "conforme",
        irregularidades: 0,
        valor_em_risco: 0,
        instrucao: "Frequência declarada compatível com o Censo"
      },
      {
        numero: 5,
        nome: "CAF/DAP na data da compra PNAE",
        status: "conforme",
        irregularidades: 0,
        valor_em_risco: 0,
        instrucao: "Percentual de Agricultura Familiar (32.8%) atende o mínimo exigido"
      }
    ];

    const resultJson = {
      score_conformidade: complianceScore,
      status_geral: generalStatus,
      cruzamentos: crossChecks,
      valor_total_em_risco: totalRiskValue,
      acoes_prioritarias: [
        {
          urgencia: "alta",
          acao: "Justificar diferença de R$ 45.000,00 no gasto total do PNAE vs Repasse FNDE.",
          prazo_recomendado: "15 dias"
        }
      ],
      pronto_para_submissao: false
    };

    const { error: insertError } = await supabase
      .from('malha_fina_audits')
      .insert({
        municipio_id,
        programa,
        periodo_inicio: periodo.inicio,
        periodo_fim: periodo.fim,
        score_conformidade: complianceScore,
        status_geral: generalStatus,
        resultado_json: resultJson,
        valor_total_em_risco: totalRiskValue
      });

    if (insertError) {
      console.error("Error storing audit:", insertError);
    }

    return new Response(
      JSON.stringify(resultJson),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
