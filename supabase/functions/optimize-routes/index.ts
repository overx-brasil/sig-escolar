import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { students, school, currentRoutes, fuelType, kmPerLiter, fuelPricePerLiter } = await req.json();

    if (!students || !school || !currentRoutes) {
      return new Response(JSON.stringify({ error: "Dados obrigatórios: students, school, currentRoutes" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const emissionFactors: Record<string, number> = {
      diesel: 0.120,
      gasolina: 0.095,
      etanol: 0.040,
      gnv: 0.068,
      eletrico: 0.010,
    };

    const emissionFactor = emissionFactors[fuelType || "diesel"] || 0.120;

    const systemPrompt = `Você é um especialista em logística de transporte escolar e otimização de rotas.
Analise os pontos de embarque dos alunos e a localização da escola para sugerir rotas otimizadas.

Critérios de otimização:
1. Minimizar distância total percorrida (menor km)
2. Agrupar alunos próximos geograficamente na mesma rota
3. Eliminar sobreposições entre rotas
4. Considerar limite de capacidade por veículo
5. Priorizar segurança (evitar retornos desnecessários)

Fator de emissão do combustível: ${emissionFactor} kgCO₂/km
Consumo médio: ${kmPerLiter || 5} km/L
Preço do combustível: R$ ${fuelPricePerLiter || 6.50}/L

Responda usando a ferramenta optimize_routes.`;

    const userPrompt = `Escola localizada em: lat ${school.lat}, lng ${school.lng}

Alunos para transporte (${students.length} total):
${students.map((s: any, i: number) => `${i + 1}. ${s.name} — lat: ${s.lat}, lng: ${s.lng}`).join("\n")}

Rotas atuais (${currentRoutes.length}):
${currentRoutes.map((r: any) => `- ${r.name}: ${r.stops?.length || 0} paradas, ${r.totalKm || "?"} km estimados`).join("\n")}

Otimize as rotas para reduzir km total, combustível e emissões de CO₂. Calcule a economia em relação às rotas atuais.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "optimize_routes",
              description: "Return optimized route suggestions with savings calculations",
              parameters: {
                type: "object",
                properties: {
                  optimizedRoutes: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string", description: "Nome sugerido da rota" },
                        studentNames: { type: "array", items: { type: "string" }, description: "Nomes dos alunos nesta rota" },
                        totalKm: { type: "number", description: "Km total estimado ida+volta" },
                        estimatedFuelL: { type: "number", description: "Litros estimados" },
                        justification: { type: "string", description: "Justificativa do agrupamento" },
                      },
                      required: ["name", "studentNames", "totalKm", "estimatedFuelL", "justification"],
                    },
                  },
                  savings: {
                    type: "object",
                    properties: {
                      currentTotalKm: { type: "number" },
                      optimizedTotalKm: { type: "number" },
                      kmSaved: { type: "number" },
                      fuelSavedL: { type: "number" },
                      costSavedBRL: { type: "number" },
                      co2SavedKg: { type: "number" },
                      carbonCredits: { type: "number", description: "Créditos de carbono (1 crédito = 1 ton CO₂)" },
                      carbonCreditValueBRL: { type: "number", description: "Valor em R$ (R$ 80/ton)" },
                    },
                    required: ["currentTotalKm", "optimizedTotalKm", "kmSaved", "fuelSavedL", "costSavedBRL", "co2SavedKg"],
                  },
                  analysis: { type: "string", description: "Análise geral da otimização com recomendações" },
                },
                required: ["optimizedRoutes", "savings", "analysis"],
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "optimize_routes" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns instantes." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA esgotados." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Erro no serviço de IA" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall?.function?.arguments) {
      return new Response(JSON.stringify({ error: "IA não retornou resultado estruturado" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const result = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("optimize-routes error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
