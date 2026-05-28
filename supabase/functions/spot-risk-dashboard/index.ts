/**
 * Edge Function: spot-risk-dashboard
 * Sincroniza dados de risco de evasão (Busca Ativa) com entidades visuais no Spot Virtual.
 * Atualiza a cor de cada entidade "dashboard" por escola conforme o nº de casos abertos.
 */
import { corsHeaders, handleCors, jsonResponse, errorResponse, validateAuth, createServiceClient } from "../_shared/response.ts";

const SPOT_BASE = "https://spotvirtual.com/api";

interface SpotEntityUpdate {
  schoolId: string;
  spotWorldId: string;
  spotEntityId: string;
  caseCount: number;
  color: string;
  label: string;
}

function riskColor(count: number): { color: string; label: string } {
  if (count >= 10) return { color: "#E74C3C", label: "Crítico" };
  if (count >= 5) return { color: "#C9952B", label: "Atenção" };
  return { color: "#1DB954", label: "Estável" };
}

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const traceId = crypto.randomUUID();
  const startMs = Date.now();

  try {
    // Auth
    const auth = await validateAuth(req);
    if (auth.error) return auth.error;

    const { supabase, userId } = auth;

    // Verify role
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    if (!profile || (profile.role !== "secretaria_educacao" && profile.role !== "desenvolvedor")) {
      return errorResponse("Acesso restrito à Secretaria de Educação", 403);
    }

    const spotToken = Deno.env.get("SPOT_TOKEN");
    if (!spotToken) {
      return errorResponse("SPOT_TOKEN não configurado", 500);
    }

    // Get active busca ativa cases grouped by school
    const serviceClient = createServiceClient();
    const { data: cases, error: casesError } = await serviceClient
      .from("busca_ativa_cases")
      .select("school_id")
      .in("status", ["Aberto", "Em Andamento"]);

    if (casesError) {
      return errorResponse(`Erro ao buscar casos: ${casesError.message}`, 500);
    }

    // Count cases per school
    const countBySchool: Record<string, number> = {};
    for (const c of cases || []) {
      if (c.school_id) {
        countBySchool[c.school_id] = (countBySchool[c.school_id] || 0) + 1;
      }
    }

    // Get spot_entities mapped as dashboard
    const { data: entities, error: entError } = await serviceClient
      .from("spot_entities")
      .select("id, spot_entity_id, spot_world_id, school_id")
      .eq("entity_type", "dashboard")
      .eq("is_active", true);

    if (entError) {
      return errorResponse(`Erro ao buscar entidades: ${entError.message}`, 500);
    }

    const updates: SpotEntityUpdate[] = [];
    const errors: string[] = [];

    for (const entity of entities || []) {
      const count = countBySchool[entity.school_id] || 0;
      const { color, label } = riskColor(count);

      try {
        const spotRes = await fetch(
          `${SPOT_BASE}/world/${entity.spot_world_id}/entity/${entity.spot_entity_id}`,
          {
            method: "PUT",
            headers: {
              "Authorization": `Bearer ${spotToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              color,
              name: `Evasão: ${label} (${count} casos)`,
            }),
          }
        );

        if (!spotRes.ok) {
          const errText = await spotRes.text();
          errors.push(`Entity ${entity.spot_entity_id}: ${spotRes.status} - ${errText}`);
        } else {
          updates.push({
            schoolId: entity.school_id,
            spotWorldId: entity.spot_world_id,
            spotEntityId: entity.spot_entity_id,
            caseCount: count,
            color,
            label,
          });

          // Update last_synced_at
          await serviceClient
            .from("spot_entities")
            .update({ last_synced_at: new Date().toISOString() })
            .eq("id", entity.id);
        }
      } catch (fetchErr) {
        errors.push(`Entity ${entity.spot_entity_id}: ${String(fetchErr)}`);
      }
    }

    const ms = Date.now() - startMs;

    return jsonResponse({
      traceId,
      ms,
      ts: new Date().toISOString(),
      synced: updates.length,
      errors: errors.length,
      details: { updates, errors },
    });
  } catch (err) {
    return jsonResponse(
      { traceId, error: String(err), ms: Date.now() - startMs, ts: new Date().toISOString() },
      500
    );
  }
});
