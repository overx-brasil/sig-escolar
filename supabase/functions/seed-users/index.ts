import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const users = [
    { email: "admin@edugestao.com", password: "Edu@2026", full_name: "Ana Secretária Municipal", role: "secretaria_educacao", school_id: null },
    { email: "diretor@edugestao.com", password: "Edu@2026", full_name: "Carlos Alberto Silva", role: "diretor", school_id: null },
    { email: "secretario@edugestao.com", password: "Edu@2026", full_name: "Mariana Oliveira Costa", role: "secretario_escolar", school_id: null },
    { email: "professor@edugestao.com", password: "Edu@2026", full_name: "Pedro Henrique Souza", role: "professor", school_id: null },
    { email: "pai@edugestao.com", password: "Edu@2026", full_name: "Roberto Nascimento Lima", role: "pai_responsavel", school_id: null },
    { email: "coordenador@edugestao.com", password: "Edu@2026", full_name: "Francisca Moreira", role: "coordenador_pedagogico", school_id: null },
    { email: "nutricionista@edugestao.com", password: "Edu@2026", full_name: "Joana Ferreira Alves", role: "nutricionista", school_id: null },
    { email: "transporte@edugestao.com", password: "Edu@2026", full_name: "Antônio Pereira Gomes", role: "coordenador_transporte", school_id: null },
    { email: "dev@sigescolar.com", password: "Dev@2026", full_name: "Desenvolvedor", role: "desenvolvedor", school_id: null },
  ];

  const results = [];

  for (const u of users) {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
      user_metadata: { full_name: u.full_name, role: u.role, must_change_password: false },
    });

    if (error) {
      results.push({ email: u.email, error: error.message });
      continue;
    }

    results.push({ email: u.email, id: data.user?.id, success: true });
  }

  return new Response(JSON.stringify({ results }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
