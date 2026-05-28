import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GOVBR_CLIENT_ID = Deno.env.get("GOVBR_CLIENT_ID");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!GOVBR_CLIENT_ID) {
      return new Response(
        JSON.stringify({ error: "Credenciais gov.br não configuradas. Contate o administrador." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { redirect_uri } = await req.json();

    if (!redirect_uri || typeof redirect_uri !== "string") {
      return new Response(
        JSON.stringify({ error: "redirect_uri é obrigatório" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate random state for CSRF protection
    const stateBytes = new Uint8Array(32);
    crypto.getRandomValues(stateBytes);
    const stateRandom = Array.from(stateBytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    // Encode frontend redirect_uri into state so callback can redirect back
    const compositeState = `${stateRandom}|${btoa(redirect_uri)}`;

    // Save state to database
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { error: insertError } = await supabase
      .from("govbr_auth_states")
      .insert({ state: compositeState });

    if (insertError) {
      console.error("Error saving state:", insertError);
      return new Response(
        JSON.stringify({ error: "Erro interno ao iniciar autenticação" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // The callback URL is the govbr-auth-callback edge function
    const callbackUrl = `${SUPABASE_URL}/functions/v1/govbr-auth-callback`;

    const params = new URLSearchParams({
      response_type: "code",
      client_id: GOVBR_CLIENT_ID,
      scope: "openid email profile govbr_confiabilidades",
      redirect_uri: callbackUrl,
      state: compositeState,
      nonce: crypto.randomUUID(),
    });

    const authorizeUrl = `https://sso.acesso.gov.br/authorize?${params.toString()}`;

    return new Response(
      JSON.stringify({ url: authorizeUrl }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("govbr-auth-start error:", err);
    return new Response(
      JSON.stringify({ error: "Erro ao iniciar autenticação gov.br" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
