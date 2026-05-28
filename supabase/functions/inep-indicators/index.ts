import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const ALL_STATE_CODES = "11,12,13,14,15,16,17,21,22,23,24,25,26,27,28,29,31,32,33,35,41,42,43,50,51,52,53";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { action, state_code } = await req.json().catch(() => ({
      action: "sync_all",
      state_code: null,
    }));

    if (action === "sync_all") {
      const results = { ibge: 0, ideb: 0, errors: [] as string[] };

      const [ibgeIndicators, idebCount] = await Promise.allSettled([
        fetchAllStatesIndicators(),
        fetchAndSaveIdeb(supabase),
      ]).then((settled) => [
        settled[0].status === "fulfilled" ? settled[0].value : (() => { results.errors.push("IBGE: " + (settled[0] as PromiseRejectedResult).reason); return []; })(),
        settled[1].status === "fulfilled" ? settled[1].value : (() => { results.errors.push("IDEB: " + (settled[1] as PromiseRejectedResult).reason); return 0; })(),
      ]);

      results.ibge = await saveIndicators(supabase, ibgeIndicators as any[]);
      results.ideb = idebCount as number;

      return jsonResponse({
        success: true,
        count: results.ibge + results.ideb,
        details: results,
      });
    }

    if (action === "fetch_ibge") {
      const sc = state_code || "23";
      const indicators = await fetchIBGEIndicators(sc);
      const savedCount = await saveIndicators(supabase, indicators);
      return jsonResponse({ success: true, count: savedCount });
    }

    if (action === "fetch_ideb") {
      const count = await fetchAndSaveIdeb(supabase, state_code || null);
      return jsonResponse({ success: true, count });
    }

    if (action === "get_cached") {
      let query = supabase
        .from("education_indicators")
        .select("*")
        .order("period", { ascending: false });
      if (state_code) query = query.eq("state_code", state_code);
      const { data, error } = await query.limit(500);
      if (error) throw error;
      return jsonResponse({ indicators: data || [] });
    }

    return jsonResponse({ error: "Invalid action" }, 400);
  } catch (err) {
    console.error("inep-indicators error:", err);
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Unknown error" },
      500
    );
  }
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ── Save helpers ──────────────────────────────────────────────

async function saveIndicators(supabase: any, indicators: any[]): Promise<number> {
  if (indicators.length === 0) return 0;
  const { error } = await supabase
    .from("education_indicators")
    .upsert(indicators, { onConflict: "indicator_code,municipality_code,period" });
  if (!error) return indicators.length;

  console.error("Batch upsert error, trying individual:", error.message);
  let count = 0;
  for (const ind of indicators) {
    const { error: e } = await supabase
      .from("education_indicators")
      .upsert(ind, { onConflict: "indicator_code,municipality_code,period" });
    if (!e) count++;
  }
  return count;
}

function isValidValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  const str = String(value).trim();
  return str !== "" && str !== ".." && str !== "..." && str !== "-" && str !== "X" && !isNaN(parseFloat(str));
}

// ── IBGE Agregados (SIDRA) ───────────────────────────────────

async function fetchSidraTable(
  tableId: string, variableId: string, periods: string,
  locality: string, indicatorName: string, indicatorCodePrefix: string,
  unit: string, extraClassification?: string
): Promise<any[]> {
  const indicators: any[] = [];
  try {
    let url = `https://servicodados.ibge.gov.br/api/v3/agregados/${tableId}/periodos/${periods}/variaveis/${variableId}?localidades=${locality}`;
    if (extraClassification) url += `&classificacao=${extraClassification}`;

    console.log(`Fetching SIDRA: ${tableId} -> ${url.substring(0, 140)}...`);
    const res = await fetch(url, { signal: AbortSignal.timeout(25000) });
    if (!res.ok) {
      console.log(`IBGE ${tableId} returned ${res.status}`);
      return indicators;
    }

    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return indicators;

    for (const variable of data) {
      for (const result of variable.resultados || []) {
        for (const location of result.series || []) {
          const locId = location.localidade?.id || "";
          const locName = location.localidade?.nome || "";
          for (const [period, value] of Object.entries(location.serie || {})) {
            if (isValidValue(value)) {
              indicators.push({
                source: "ibge",
                indicator_name: indicatorName,
                indicator_code: `${indicatorCodePrefix}_${locId}`,
                state_code: locId,
                municipality_code: locId,
                municipality_name: locName,
                period,
                value: parseFloat(value as string),
                unit,
                metadata: { table: tableId, variable: variableId },
              });
            }
          }
        }
      }
    }
  } catch (e) {
    console.error(`IBGE ${tableId} error:`, (e as Error).message);
  }
  return indicators;
}

async function fetchIBGEIndicators(stateCode: string) {
  const locality = `N3%5B${stateCode}%5D`;
  return fetchIBGEByLocality(locality, stateCode);
}

async function fetchAllStatesIndicators() {
  const locality = "N3%5Ball%5D";
  return fetchIBGEByLocality(locality, "all");
}

async function fetchIBGEByLocality(locality: string, label: string) {
  const allPeriods = "2012|2013|2014|2015|2016|2017|2018|2019|2020|2021|2022|2023|2024";

  const [analfabetismo, instrucao, anosEstudo] = await Promise.all([
    fetchSidraTable("7113", "10267", allPeriods, locality,
      "Taxa de Analfabetismo (15+ anos)", "ibge_analfabetismo", "%",
      "2%5B6794%5D|58%5B2795%5D"),
    fetchSidraTable("7267", "4104", allPeriods, locality,
      "Nível de Instrução (25+ anos - Superior completo)", "ibge_instrucao", "%",
      "2%5B6794%5D|1568%5B99713%5D"),
    fetchSidraTable("7126", "3593", allPeriods, locality,
      "Anos Médios de Estudo (15+ anos)", "ibge_anos_estudo", "anos",
      "2%5B6794%5D|58%5B2795%5D"),
  ]);

  const indicators = [...analfabetismo, ...instrucao, ...anosEstudo];
  console.log(`IBGE fetch [${label}]: ${indicators.length} indicators (analf=${analfabetismo.length}, instr=${instrucao.length}, anos=${anosEstudo.length})`);
  return indicators;
}

// ── IBGE API Pesquisas – IDEB oficial ─────────────────────────

const IDEB_INDICATORS: Record<string, string> = {
  "78183": "Anos Iniciais",
  "78184": "Anos Finais",
  "78186": "Ensino Médio",
  "78191": "Anos Iniciais - Rede Privada",
  "78192": "Anos Finais - Rede Pública",
};

async function fetchAndSaveIdeb(supabase: any, singleStateCode?: string | null): Promise<number> {
  try {
    const indicatorIds = Object.keys(IDEB_INDICATORS).join("|");
    const localidade = singleStateCode || ALL_STATE_CODES;
    const url = `https://servicodados.ibge.gov.br/api/v1/pesquisas/40/indicadores/${indicatorIds}?localidade=${localidade}`;

    console.log(`Fetching IDEB Pesquisas: ${url.substring(0, 120)}...`);
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) {
      console.error(`IDEB API returned ${res.status}`);
      return 0;
    }

    const data = await res.json();
    if (!Array.isArray(data)) return 0;

    const rows: any[] = [];

    for (const indicator of data) {
      const indId = String(indicator.id);
      const educLevel = IDEB_INDICATORS[indId] || indId;

      const resByLocality = indicator.res || {};
      for (const [locCode, yearData] of Object.entries(resByLocality)) {
        if (!yearData || typeof yearData !== "object") continue;
        for (const [year, val] of Object.entries(yearData as Record<string, unknown>)) {
          if (!isValidValue(val)) continue;
          const numYear = parseInt(year);
          if (isNaN(numYear) || numYear < 2005) continue;

          rows.push({
            year: numYear,
            education_level: educLevel,
            entity_type: "estado",
            entity_name: getStateName(locCode),
            inep_code: locCode,
            actual_result: parseFloat(String(val)),
            source: "ibge_pesquisas_40",
          });
        }
      }
    }

    if (rows.length === 0) return 0;

    const { error } = await supabase
      .from("ideb_goals")
      .upsert(rows, { onConflict: "year,education_level,inep_code" });

    if (error) {
      console.error("IDEB upsert error:", error.message);
      let count = 0;
      for (const row of rows) {
        const { error: e } = await supabase
          .from("ideb_goals")
          .upsert(row, { onConflict: "year,education_level,inep_code" });
        if (!e) count++;
      }
      return count;
    }

    console.log(`IDEB: ${rows.length} records saved`);
    return rows.length;
  } catch (e) {
    console.error("IDEB fetch error:", (e as Error).message);
    return 0;
  }
}

function getStateName(code: string): string {
  const map: Record<string, string> = {
    "11": "Rondônia", "12": "Acre", "13": "Amazonas", "14": "Roraima",
    "15": "Pará", "16": "Amapá", "17": "Tocantins", "21": "Maranhão",
    "22": "Piauí", "23": "Ceará", "24": "Rio Grande do Norte", "25": "Paraíba",
    "26": "Pernambuco", "27": "Alagoas", "28": "Sergipe", "29": "Bahia",
    "31": "Minas Gerais", "32": "Espírito Santo", "33": "Rio de Janeiro",
    "35": "São Paulo", "41": "Paraná", "42": "Santa Catarina",
    "43": "Rio Grande do Sul", "50": "Mato Grosso do Sul", "51": "Mato Grosso",
    "52": "Goiás", "53": "Distrito Federal",
  };
  return map[code] || code;
}
