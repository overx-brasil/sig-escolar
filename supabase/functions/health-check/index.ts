import { corsHeaders, jsonResponse, errorResponse, handleCors, createServiceClient } from "../_shared/response.ts";

const SYSTEM_VERSION = "2.9.0";

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const supabase = createServiceClient();

    const start = Date.now();

    // 1. DB connectivity
    const { error: dbError } = await supabase.from("profiles").select("id", { count: "exact", head: true });
    const dbLatency = Date.now() - start;

    // 2. Count key tables
    const tables = ["profiles", "students", "schools", "classes", "teachers", "attendance"];
    const counts: Record<string, number> = {};
    for (const t of tables) {
      const { count } = await supabase.from(t as any).select("*", { count: "exact", head: true });
      counts[t] = count ?? 0;
    }

    // 3. Auth service check
    const authStart = Date.now();
    const { error: authErr } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1 });
    const authLatency = Date.now() - authStart;

    // 4. Storage check
    const storageStart = Date.now();
    const { data: buckets } = await supabase.storage.listBuckets();
    const storageLatency = Date.now() - storageStart;

    const healthy = !dbError && !authErr;

    // Log health check
    await supabase.from("api_health_checks").insert({
      function_name: "health-check",
      status: healthy ? "healthy" : "degraded",
      response_time_ms: Date.now() - start,
      error_message: dbError?.message || authErr?.message || null,
    });

    return jsonResponse({
      status: healthy ? "healthy" : "degraded",
      version: SYSTEM_VERSION,
      timestamp: new Date().toISOString(),
      services: {
        database: { status: dbError ? "error" : "ok", latency_ms: dbLatency },
        auth: { status: authErr ? "error" : "ok", latency_ms: authLatency },
        storage: { status: "ok", latency_ms: storageLatency, buckets: buckets?.length ?? 0 },
      },
      tables: counts,
      total_tables: Object.keys(counts).length,
    });
  } catch (err) {
    console.error("health-check error:", err);
    return errorResponse("Erro interno no health-check", 500);
  }
});
