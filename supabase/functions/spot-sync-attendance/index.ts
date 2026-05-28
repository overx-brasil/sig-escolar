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

    const { world_id, user_id, event, timestamp } = await req.json();

    // 1. Validar se o evento é de entrada ou presença periódica
    if (event !== "user_joined" && event !== "presence_check") {
      return new Response(JSON.stringify({ message: "Evento ignorado" }), { headers: corsHeaders });
    }

    // 2. Localizar o aluno no mapeamento de usuários Spot
    const { data: mapping, error: mapError } = await supabase
      .from("spot_user_mappings")
      .select("student_id")
      .eq("spot_user_id", user_id)
      .not("student_id", "is", null)
      .maybeSingle();

    if (mapError || !mapping) {
      console.log(`Usuário Spot ${user_id} não vinculado a nenhum aluno no mapeamento.`);
      return new Response(JSON.stringify({ error: "Aluno não mapeado no Spot" }), { status: 404, headers: corsHeaders });
    }

    // 2b. Localizar a matrícula ativa deste aluno
    const { data: enrollment, error: enrollError } = await supabase
      .from("enrollments")
      .select("student_id, class_id")
      .eq("student_id", mapping.student_id)
      .eq("status", "Matriculado")
      .maybeSingle();

    if (enrollError || !enrollment) {
      console.log(`Aluno ${mapping.student_id} não possui matrícula ativa.`);
      return new Response(JSON.stringify({ error: "Matrícula não encontrada" }), { status: 404, headers: corsHeaders });
    }

    // 3. Registrar ou atualizar a frequência
    const today = new Date().toISOString().split("T")[0];
    
    const { error: attError } = await supabase
      .from("attendance")
      .upsert({
        student_id: enrollment.student_id,
        class_id: enrollment.class_id,
        date: today,
        status: "present",
        source: "spot",
        metadata: { world_id, sync_at: new Date().toISOString() }
      }, { onConflict: "student_id,class_id,date" });

    if (attError) throw attError;

    // 4. Log de auditoria LGPD (automático)
    await supabase.from("spot_lgpd_logs").insert({
      action: "AUTO_ATTENDANCE_SYNC",
      resource_type: "attendance",
      resource_id: enrollment.student_id,
      metadata: { world_id, user_id }
    });

    return new Response(JSON.stringify({ 
      success: true, 
      student_id: enrollment.student_id,
      message: "Presença sincronizada com sucesso!" 
    }), { 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });

  } catch (error) {
    console.error("Erro na Sincronização de Chamada Spot:", error.message);
    return new Response(JSON.stringify({ error: error.message }), { 
      status: 500, 
      headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }
});
