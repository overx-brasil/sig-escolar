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
    const { cnpj } = await req.json();
    const cleanCnpj = String(cnpj || '').replace(/\D/g, '');
    if (cleanCnpj.length !== 14) {
      return new Response(JSON.stringify({ success: false, error: 'CNPJ deve ter 14 dígitos' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: config } = await supabase.from('gov_api_config').select('*').eq('api_name', 'cnpj').single();
    if (!config?.enabled || !config.client_id || !config.vault_secret_id) {
      // Fallback: ReceitaWS (public API, limited)
      const receitaRes = await fetch(`https://receitaws.com.br/v1/cnpj/${cleanCnpj}`, {
        headers: { 'Accept': 'application/json' },
      });
      if (!receitaRes.ok) {
        return new Response(JSON.stringify({ success: false, error: 'CNPJ não encontrado ou API indisponível' }), {
          status: receitaRes.status === 429 ? 429 : 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const receitaData = await receitaRes.json();
      const elapsed = Math.round(performance.now() - start);
      await supabase.from('gov_api_logs').insert({
        api_name: 'cnpj', endpoint: `/receitaws/${cleanCnpj}`, request_hash: cleanCnpj,
        status_code: 200, response_time_ms: elapsed, success: true,
      });
      return new Response(JSON.stringify({
        success: true, source: 'receitaws', data: {
          cnpj: receitaData.cnpj, razao_social: receitaData.nome,
          nome_fantasia: receitaData.fantasia, situacao: receitaData.situacao,
          tipo: receitaData.tipo, atividade_principal: receitaData.atividade_principal,
          logradouro: receitaData.logradouro, municipio: receitaData.municipio,
          uf: receitaData.uf, cep: receitaData.cep,
        }, response_time_ms: elapsed,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { data: clientSecret } = await supabase.rpc('get_gov_api_secret', { p_api_name: 'cnpj' });
    if (!clientSecret) throw new Error('Secret não encontrado no Vault');
    const token = await getOAuth2Token(config.token_url, config.client_id, clientSecret);
    const apiRes = await fetch(`${config.api_url}/${cleanCnpj}`, {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    const elapsed = Math.round(performance.now() - start);
    const authHeader = req.headers.get('authorization') || '';
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));

    await supabase.from('gov_api_logs').insert({
      api_name: 'cnpj', endpoint: `/${cleanCnpj}`, request_hash: cleanCnpj,
      status_code: apiRes.status, response_time_ms: elapsed, success: apiRes.ok,
      error_message: apiRes.ok ? null : `HTTP ${apiRes.status}`, user_id: user?.id || null,
    });

    if (!apiRes.ok) {
      return new Response(JSON.stringify({ success: false, error: `API retornou status ${apiRes.status}` }), {
        status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const result = await apiRes.json();
    return new Response(JSON.stringify({ success: true, source: 'gov.br', data: result, response_time_ms: elapsed }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
