import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const GATEWAY_URL = "https://connector-gateway.lovable.dev/twilio";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  // Check if Twilio connector is configured
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const TWILIO_API_KEY = Deno.env.get("TWILIO_API_KEY");

  if (!LOVABLE_API_KEY || !TWILIO_API_KEY) {
    console.log("Twilio not configured yet. Skipping queue processing.");
    return new Response(
      JSON.stringify({ processed: 0, message: "Twilio não configurado. Fila mantida como pendente." }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Fetch Twilio phone number from env or default
  const TWILIO_WHATSAPP_FROM = Deno.env.get("TWILIO_WHATSAPP_FROM") || "whatsapp:+14155238886";

  try {
    // Fetch pending messages (max 50 per run)
    const { data: messages, error: fetchErr } = await supabase
      .from("whatsapp_message_queue")
      .select("*")
      .eq("status", "pending")
      .lt("attempts", 3)
      .order("created_at", { ascending: true })
      .limit(50);

    if (fetchErr) throw fetchErr;
    if (!messages || messages.length === 0) {
      return new Response(
        JSON.stringify({ processed: 0 }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let sent = 0;
    let failed = 0;

    for (const msg of messages) {
      try {
        // Format phone for WhatsApp (add whatsapp: prefix)
        const toPhone = msg.phone.startsWith("whatsapp:")
          ? msg.phone
          : `whatsapp:+55${msg.phone.replace(/\D/g, "")}`;

        const response = await fetch(`${GATEWAY_URL}/Messages.json`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "X-Connection-Api-Key": TWILIO_API_KEY,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            To: toPhone,
            From: TWILIO_WHATSAPP_FROM,
            Body: msg.message,
          }),
        });

        const result = await response.json();

        if (response.ok) {
          await supabase
            .from("whatsapp_message_queue")
            .update({ status: "sent", sent_at: new Date().toISOString(), attempts: msg.attempts + 1 })
            .eq("id", msg.id);
          sent++;
        } else {
          console.error(`Twilio error for ${msg.id}:`, result);
          await supabase
            .from("whatsapp_message_queue")
            .update({ status: msg.attempts + 1 >= 3 ? "failed" : "pending", attempts: msg.attempts + 1 })
            .eq("id", msg.id);
          failed++;
        }
      } catch (sendErr) {
        console.error(`Error sending msg ${msg.id}:`, sendErr);
        await supabase
          .from("whatsapp_message_queue")
          .update({ attempts: msg.attempts + 1, status: msg.attempts + 1 >= 3 ? "failed" : "pending" })
          .eq("id", msg.id);
        failed++;
      }
    }

    return new Response(
      JSON.stringify({ processed: messages.length, sent, failed }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("send-whatsapp-queue error:", err);
    return new Response(
      JSON.stringify({ error: "Erro ao processar fila" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
