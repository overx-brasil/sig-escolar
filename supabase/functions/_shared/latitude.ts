/**
 * Latitude Telemetry Helper for Supabase Edge Functions (Deno)
 * Following OTLP fallback pattern for non-Node environments.
 */

export async function sendLatitudeTrace(data: {
  name: string;
  model: string;
  vendor: string;
  inputTokens?: number;
  outputTokens?: number;
  userId?: string;
  sessionId?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}) {
  const LATITUDE_API_KEY = Deno.env.get("LATITUDE_API_KEY");
  const LATITUDE_PROJECT_SLUG = Deno.env.get("LATITUDE_PROJECT_SLUG") || "my-project";

  if (!LATITUDE_API_KEY) {
    console.warn("⚠️ LATITUDE_API_KEY not found. Skipping trace.");
    return;
  }

  const traceId = crypto.randomUUID().replace(/-/g, "");
  const spanId = crypto.randomUUID().replace(/-/g, "").substring(0, 16);
  const startTime = Date.now() * 1000000;
  const endTime = (Date.now() + 10) * 1000000; // Mock duration

  const payload = {
    resourceSpans: [{
      resource: {
        attributes: [
          { key: "service.name", value: { stringValue: "sigescolar-edge-functions" } },
          { key: "telemetry.sdk.name", value: { stringValue: "latitude-deno-manual" } }
        ]
      },
      scopeSpans: [{
        scope: { name: "latitude-deno-helper" },
        spans: [{
          traceId,
          spanId,
          name: data.name,
          kind: 1, // SPAN_KIND_INTERNAL
          startTimeUnixNano: startTime.toString(),
          endTimeUnixNano: endTime.toString(),
          attributes: [
            { key: "gen_ai.system", value: { stringValue: data.vendor } },
            { key: "gen_ai.request.model", value: { stringValue: data.model } },
            { key: "gen_ai.response.model", value: { stringValue: data.model } },
            { key: "gen_ai.usage.input_tokens", value: { intValue: data.inputTokens || 0 } },
            { key: "gen_ai.usage.output_tokens", value: { intValue: data.outputTokens || 0 } },
            { key: "user.id", value: { stringValue: data.userId || "" } },
            { key: "session.id", value: { stringValue: data.sessionId || "" } },
            { key: "latitude.tags", value: { stringValue: JSON.stringify(data.tags || []) } },
            { key: "latitude.metadata", value: { stringValue: JSON.stringify(data.metadata || {}) } }
          ]
        }]
      }]
    }]
  };

  try {
    const response = await fetch("https://ingest.latitude.so/v1/traces", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LATITUDE_API_KEY}`,
        "X-Latitude-Project": LATITUDE_PROJECT_SLUG,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      console.error(`❌ Latitude ingest failed: ${response.status} ${await response.text()}`);
    }
  } catch (error) {
    console.error("❌ Error sending Latitude trace:", error);
  }
}
