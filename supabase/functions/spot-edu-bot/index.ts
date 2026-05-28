import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { thread_id, message, user_id, world_id } = await req.json();
    const SPOT_TOKEN = Deno.env.get("SPOT_TOKEN");

    // 1. Identificar o mapeamento do usuário Spot
    const { data: mapping, error: mapError } = await supabase
      .from("spot_user_mappings")
      .select("teacher_id, parent_id")
      .eq("spot_user_id", user_id)
      .maybeSingle();

    if (mapError || !mapping) {
      return new Response(JSON.stringify({ error: "Usuário Spot não mapeado no SIG" }), { status: 404, headers: corsHeaders });
    }

    const profileId = mapping.teacher_id || mapping.parent_id;
    if (!profileId) {
      return new Response(JSON.stringify({ error: "Vínculo de perfil não encontrado" }), { status: 404, headers: corsHeaders });
    }

    // 1b. Buscar o perfil correspondente
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", profileId)
      .maybeSingle();

    if (profileError || !profile) {
      return new Response(JSON.stringify({ error: "Usuário não vinculado ao SIG" }), { status: 404, headers: corsHeaders });
    }

    // 2. Chamar o Agente IA existente no SIG (Edu)
    const aiResponse = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/ai-agent-chat`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        question: message.text,
        message: message.text,
        userId: profile.id,
        role: profile.role,
        context: { world_id, source: "spot_virtual" }
      }),
    });

    const { response } = await aiResponse.json();

    // 3. Responder no Thread do Spot
    // endpoint fictício baseado na API do Spot
    const spotRes = await fetch(`https://api.spot.io/v1/threads/${thread_id}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SPOT_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ 
        text: `🤖 **Edu (SIG):** ${response}`,
        author_name: "Edu Assistente"
      }),
    });

    if (!spotRes.ok) throw new Error("Erro ao postar mensagem no Spot");

    return new Response(JSON.stringify({ success: true, response }), { 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });

  } catch (error) {
    console.error("Erro no Bot Edu para Spot:", error.message);
    return new Response(JSON.stringify({ error: error.message }), { 
      status: 500, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }
});
