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
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  if (!res.ok) throw new Error(`OAuth2 token error: ${res.status}`);
  const data = await res.json();
  return data.access_token;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const start = performance.now();
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  try {
    const { cpf } = await req.json();

    // Validate CPF format (11 digits)
    const cleanCpf = String(cpf || '').replace(/\D/g, '');
    if (cleanCpf.length !== 11) {
      return new Response(JSON.stringify({ success: false, error: 'CPF deve ter 11 dígitos' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get API config
    const { data: config } = await supabase
      .from('gov_api_config')
      .select('*')
      .eq('api_name', 'cpf')
      .single();

    if (!config || !config.enabled || !config.client_id || !config.vault_secret_id) {
      return new Response(JSON.stringify({
        success: false,
        error: 'API CPF não configurada. Cadastre as credenciais na aba APIs Governamentais.',
        not_configured: true,
      }), { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Get secret from Vault
    const { data: clientSecret } = await supabase.rpc('get_gov_api_secret', { p_api_name: 'cpf' });
    if (!clientSecret) throw new Error('Secret não encontrado no Vault');

    // Get OAuth2 token
    const token = await getOAuth2Token(config.token_url, config.client_id, clientSecret);

    // Call gov.br API
    const apiRes = await fetch(`${config.api_url}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        key: { cpf: cleanCpf },
        answer: { nome: true, sexo: true, data_nascimento: true, situacao_cpf: true },
      }),
    });

    const elapsed = Math.round(performance.now() - start);
    const cpfHash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cleanCpf))
      .then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join(''));

    // Log the call
    const authHeader = req.headers.get('authorization') || '';
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace('Bearer ', ''));

    await supabase.from('gov_api_logs').insert({
      api_name: 'cpf',
      endpoint: '/validate/pf',
      request_hash: cpfHash,
      status_code: apiRes.status,
      response_time_ms: elapsed,
      success: apiRes.ok,
      error_message: apiRes.ok ? null : `HTTP ${apiRes.status}`,
      user_id: user?.id || null,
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
    const elapsed = Math.round(performance.now() - start);
    return new Response(JSON.stringify({ success: false, error: err.message, response_time_ms: elapsed }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
