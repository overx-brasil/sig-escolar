import { z } from "https://esm.sh/zod@3.23.8";
import { corsHeaders, jsonResponse, errorResponse, handleCors, createServiceClient } from "../_shared/response.ts";

const BodySchema = z.object({
  cpf: z.string().optional(),
  nis: z.string().optional(),
}).refine(
  (data) => (data.cpf && data.cpf.replace(/\D/g, "").length === 11) || (data.nis && data.nis.replace(/\D/g, "").length === 11),
  { message: "Informe CPF (11 dígitos) ou NIS (11 dígitos)" }
);

function trace(fn: string) {
  const traceId = crypto.randomUUID();
  const t0 = Date.now();
  const log = (event: string, extra: Record<string, unknown> = {}) =>
    console.log(JSON.stringify({ fn, traceId, event, ms: Date.now() - t0, ts: new Date().toISOString(), ...extra }));
  return { traceId, log };
}

async function getOAuth2Token(tokenUrl: string, clientId: string, clientSecret: string): Promise<string> {
  const res = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }),
  });
  if (!res.ok) throw new Error(`OAuth2 token error: ${res.status}`);
  return (await res.json()).access_token;
}

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const { traceId, log } = trace("gov-cadunico-check");
  log("start");

  try {
    const supabase = createServiceClient();

    const body = await req.json();
    const parsed = BodySchema.safeParse(body);
    if (!parsed.success) {
      log("validation_error", { errors: parsed.error.flatten() });
      return errorResponse(parsed.error.issues[0]?.message || "Dados inválidos", 400);
    }

    const cleanCpf = String(parsed.data.cpf || "").replace(/\D/g, "");
    const cleanNis = String(parsed.data.nis || "").replace(/\D/g, "");

    const { data: config } = await supabase.from("gov_api_config").select("*").eq("api_name", "cadunico").single();
    if (!config?.enabled || !config.client_id || !config.vault_secret_id) {
      log("not_configured");
      return jsonResponse({ success: false, error: "API CadÚnico não configurada.", not_configured: true }, 422);
    }

    const { data: clientSecret } = await supabase.rpc('get_gov_api_secret', { p_api_name: 'cadunico' });
    if (!clientSecret) throw new Error('Secret não encontrado no Vault');
    const token = await getOAuth2Token(config.token_url, config.client_id, clientSecret);
    const queryParam = cleanCpf.length === 11 ? `cpf=${cleanCpf}` : `nis=${cleanNis}`;
    const apiRes = await fetch(`${config.api_url}?${queryParam}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const elapsed = Math.round(Date.now() - (Date.now() - parseInt(String(Date.now()))));
    const identifier = cleanCpf || cleanNis;
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identifier))
      .then((buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join(""));

    const authHeader = req.headers.get("authorization") || "";
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));

    await supabase.from("gov_api_logs").insert({
      api_name: "cadunico", endpoint: "/consulta", request_hash: hash,
      status_code: apiRes.status, response_time_ms: elapsed, success: apiRes.ok,
      error_message: apiRes.ok ? null : `HTTP ${apiRes.status}`, user_id: user?.id || null,
    });

    if (!apiRes.ok) {
      log("api_error", { status: apiRes.status });
      return jsonResponse({ success: false, error: `API retornou status ${apiRes.status}` }, 502);
    }

    const result = await apiRes.json();
    log("ok", { status: apiRes.status });
    return jsonResponse({ success: true, data: result, response_time_ms: elapsed, traceId });
  } catch (err: any) {
    log("error", { msg: err.message });
    return errorResponse(err.message, 500);
  }
});
