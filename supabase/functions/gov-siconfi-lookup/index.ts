import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function getOAuth2Token(tokenUrl: string, clientId: string, clientSecret: string): Promise<string> {
  const res = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
  });
  if (!res.ok) throw new Error(`OAuth2 token error: ${res.status}`);
  return (await res.json()).access_token;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const start = performance.now();
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  try {
    const { ente, exercicio, anexo } = await req.json();

    if (!ente || !exercicio) {
      return new Response(JSON.stringify({ success: false, error: 'Informe ente e exercício' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: config } = await supabase.from('gov_api_config').select('*').eq('api_name', 'siconfi').single();
    if (!config?.enabled || !config.client_id || !config.vault_secret_id) {
      return new Response(JSON.stringify({
        success: false, error: 'API SICONFI não configurada.',
        not_configured: true,
      }), { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { data: clientSecret } = await supabase.rpc('get_gov_api_secret', { p_api_name: 'siconfi' });
    if (!clientSecret) throw new Error('Secret não encontrado no Vault');
    const token = await getOAuth2Token(config.token_url, config.client_id, clientSecret);
    const params = new URLSearchParams({ ente: String(ente), exercicio: String(exercicio) });
    if (anexo) params.set('anexo', String(anexo));

    const apiRes = await fetch(`${config.api_url}?${params}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    const elapsed = Math.round(performance.now() - start);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ente}-${exercicio}`))
      .then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join(''));

    const authHeader = req.headers.get('authorization') || '';
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));

    await supabase.from('gov_api_logs').insert({
      api_name: 'siconfi', endpoint: '/extrato', request_hash: hash,
      status_code: apiRes.status, response_time_ms: elapsed, success: apiRes.ok,
      error_message: apiRes.ok ? null : `HTTP ${apiRes.status}`, user_id: user?.id || null,
    });

    if (!apiRes.ok) {
      return new Response(JSON.stringify({ success: false, error: `API retornou status ${apiRes.status}` }), {
        status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const result = await apiRes.json();
    return new Response(JSON.stringify({ success: true, data: result, response_time_ms: elapsed }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
