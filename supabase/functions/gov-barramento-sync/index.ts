import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Get the request body (usually from a cron job or manual trigger)
    const body = await req.json().catch(() => ({}));

    // If it's a specific record to process
    let query = supabaseClient
      .from("federal_sync_queue")
      .select("*")
      .eq("status", "PENDING")
      .order("created_at", { ascending: true })
      .limit(50); // Process batch of 50

    if (body.record_id) {
        query = supabaseClient.from("federal_sync_queue").select("*").eq("id", body.record_id);
    }

    const { data: queueItems, error: fetchError } = await query;

    if (fetchError) {
      throw fetchError;
    }

    if (!queueItems || queueItems.length === 0) {
      return new Response(
        JSON.stringify({ message: "No pending items in queue", processed: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`[Barramento Federal] Processing ${queueItems.length} items`);
    const results = [];

    for (const item of queueItems) {
      try {
        // Mark as processing
        await supabaseClient
          .from("federal_sync_queue")
          .update({ status: "PROCESSING" })
          .eq("id", item.id);

        console.log(`[Barramento Federal] Syncing ${item.payload_type} to ${item.target_system}`);

        // --- SIMULAÇÃO DA CHAMADA À API FEDERAL ---
        // Aqui teríamos o fetch() real para api.fnde.gov.br ou educacenso.inep.gov.br
        
        const isFNDE = item.target_system === 'FNDE';
        const isINEP = item.target_system === 'INEP';
        
        // Simulating network delay
        await new Promise((resolve) => setTimeout(resolve, 800));
        
        // Simulação de resposta (90% sucesso)
        const isSuccess = Math.random() > 0.1;
        
        if (isSuccess) {
            // Mark as synced
            await supabaseClient
              .from("federal_sync_queue")
              .update({ 
                  status: "SYNCED",
                  error_message: null
              })
              .eq("id", item.id);
              
            results.push({ id: item.id, status: "SYNCED" });
        } else {
            throw new Error(`Federal API Error: 503 Service Unavailable (${item.target_system})`);
        }

      } catch (err: any) {
        console.error(`[Barramento Federal] Error on item ${item.id}:`, err);
        
        // Revert status to failed or pending
        const newRetryCount = (item.retry_count || 0) + 1;
        const newStatus = newRetryCount >= 3 ? "FAILED" : "PENDING";
        
        await supabaseClient
          .from("federal_sync_queue")
          .update({ 
              status: newStatus,
              retry_count: newRetryCount,
              error_message: err.message
          })
          .eq("id", item.id);
          
        results.push({ id: item.id, status: newStatus, error: err.message });
      }
    }

    return new Response(
      JSON.stringify({ 
          message: `Processed ${queueItems.length} items`,
          results
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: any) {
    console.error("Critical error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
