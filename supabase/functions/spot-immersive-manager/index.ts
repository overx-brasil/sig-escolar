import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { action, lesson_id, session_type, metadata } = await req.json();
    const SPOT_TOKEN = Deno.env.get("SPOT_TOKEN");

    // 1. Get user from Auth
    const authHeader = req.headers.get("Authorization");
    const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader?.replace("Bearer ", ""));
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), { 
        status: 401, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }

    // 2. Log LGPD action
    await supabase.from("spot_lgpd_logs").insert({
      user_id: user.id,
      action: `SPOT_SESSION_${action.toUpperCase()}`,
      resource_type: session_type,
      resource_id: lesson_id,
      user_agent: req.headers.get("user-agent"),
    });

    // 3. Handle specific actions
    if (action === "start_session") {
      // In production, we would call Spot API: https://api.spot.io/v1/worlds
      // const res = await fetch("https://api.spot.io/v1/worlds", { ... });
      
      const world_id = `world_${lesson_id || "global"}_${Date.now()}`;
      
      // Save session in SIG DB
      const { data: session, error: sessionError } = await supabase
        .from("spot_immersive_sessions")
        .insert({
          lesson_id,
          teacher_id: user.id,
          world_id,
          session_type,
          metadata: { ...metadata, platform: "spot_virtual" }
        })
        .select()
        .single();

      if (sessionError) throw sessionError;

      return new Response(JSON.stringify({ 
        world_id, 
        session_id: session.id,
        message: "Sessão imersiva iniciada com sucesso!" 
      }), { 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }

    if (action === "sync_interaction") {
      const { session_id, interaction_type, interaction_data } = await req.json();
      
      await supabase.from("spot_interactions").insert({
        session_id,
        student_id: user.id,
        interaction_type,
        interaction_data
      });
      
      return new Response(JSON.stringify({ status: "synced" }), { 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      });
    }

    return new Response(JSON.stringify({ error: "Ação inválida" }), { 
      status: 400, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });

  } catch (error) {
    console.error("Erro na Edge Function Spot:", error.message);
    return new Response(JSON.stringify({ error: error.message }), { 
      status: 500, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }
});
