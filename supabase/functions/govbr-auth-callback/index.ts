import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");

    const GOVBR_CLIENT_ID = Deno.env.get("GOVBR_CLIENT_ID")!;
    const GOVBR_CLIENT_SECRET = Deno.env.get("GOVBR_CLIENT_SECRET")!;
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!code || !state) {
      return errorRedirect("Parâmetros inválidos na resposta do gov.br");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Validate state (CSRF protection)
    const { data: stateRecord, error: stateError } = await supabase
      .from("govbr_auth_states")
      .select("*")
      .eq("state", state)
      .eq("used", false)
      .single();

    if (stateError || !stateRecord) {
      return errorRedirect("Estado de autenticação inválido ou expirado");
    }

    // Check expiration (10 minutes)
    const createdAt = new Date(stateRecord.created_at).getTime();
    if (Date.now() - createdAt > 10 * 60 * 1000) {
      await supabase.from("govbr_auth_states").update({ used: true }).eq("id", stateRecord.id);
      return errorRedirect("Sessão de autenticação expirada. Tente novamente.");
    }

    // Mark state as used
    await supabase.from("govbr_auth_states").update({ used: true }).eq("id", stateRecord.id);

    // Extract frontend redirect_uri from composite state
    let frontendRedirectUri = "";
    try {
      const parts = state.split("|");
      if (parts.length >= 2) {
        frontendRedirectUri = atob(parts[1]);
      }
    } catch {
      return errorRedirect("Estado de autenticação malformado");
    }

    // Exchange code for tokens
    const callbackUrl = `${SUPABASE_URL}/functions/v1/govbr-auth-callback`;
    const tokenResponse = await fetch("https://sso.acesso.gov.br/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${btoa(`${GOVBR_CLIENT_ID}:${GOVBR_CLIENT_SECRET}`)}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code: code,
        redirect_uri: callbackUrl,
      }).toString(),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      console.error("Token exchange failed:", errText);
      return errorRedirect("Falha ao trocar código de autenticação com gov.br");
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Fetch user info from gov.br
    const userinfoResponse = await fetch("https://sso.acesso.gov.br/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!userinfoResponse.ok) {
      console.error("Userinfo failed:", await userinfoResponse.text());
      return errorRedirect("Falha ao obter dados do usuário do gov.br");
    }

    const userinfo = await userinfoResponse.json();
    const cpf = userinfo.sub?.replace(/\D/g, ""); // sub is usually the CPF
    const email = userinfo.email;
    const name = userinfo.name;

    if (!cpf && !email) {
      return errorRedirect("Não foi possível identificar o usuário. CPF ou e-mail ausente.");
    }

    // Find existing user in profiles by CPF or email
    let profile = null;

    if (cpf) {
      const { data } = await supabase
        .from("profiles")
        .select("id, email")
        .eq("cpf", cpf)
        .maybeSingle();
      profile = data;
    }

    if (!profile && email) {
      const { data } = await supabase
        .from("profiles")
        .select("id, email")
        .eq("email", email.toLowerCase())
        .maybeSingle();
      profile = data;
    }

    if (!profile) {
      return errorRedirect(
        "Usuário não encontrado no sistema. Somente usuários pré-cadastrados podem autenticar via gov.br."
      );
    }

    // Update govbr_sub on the profile
    if (cpf) {
      await supabase
        .from("profiles")
        .update({ govbr_sub: userinfo.sub })
        .eq("id", profile.id);
    }

    // Generate a magic link for the user via Supabase Admin API
    const { data: magicData, error: magicError } = await supabase.auth.admin.generateLink({
      type: "magiclink",
      email: profile.email,
      options: {
        redirectTo: frontendRedirectUri || undefined,
      },
    });

    if (magicError || !magicData) {
      console.error("Magic link error:", magicError);
      return errorRedirect("Erro ao gerar sessão de autenticação");
    }

    // The magic link contains the token hash — redirect user to verify it
    const magicLinkUrl = magicData.properties?.action_link;

    if (!magicLinkUrl) {
      console.error("No action_link in magic link response");
      return errorRedirect("Erro ao gerar link de autenticação");
    }

    // Redirect user to the magic link which will establish the session
    return new Response(null, {
      status: 302,
      headers: { Location: magicLinkUrl },
    });
  } catch (err) {
    console.error("govbr-auth-callback error:", err);
    return errorRedirect("Erro interno na autenticação gov.br");
  }
});

function errorRedirect(message: string): Response {
  // Redirect to login with error message
  const params = new URLSearchParams({ govbr_error: message });
  // We don't know the exact frontend URL, so we use a relative approach
  // The frontend origin is embedded in the state, but on error we may not have parsed it
  // Use a simple HTML page that shows the error
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Erro - Autenticação gov.br</title></head>
<body style="font-family:sans-serif;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#f8f9fa;">
<div style="text-align:center;max-width:400px;padding:2rem;">
<h2 style="color:#E74C3C;">Erro na autenticação</h2>
<p>${message}</p>
<a href="/" style="color:#1B4F72;text-decoration:underline;">Voltar ao login</a>
</div></body></html>`;
  return new Response(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
