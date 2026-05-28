import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { corsHeaders, handleCors, jsonResponse, errorResponse, createServiceClient } from "../_shared/response.ts";

const BodySchema = z.object({
  schoolId: z.string().uuid(),
});

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const traceId = crypto.randomUUID();
  const start = Date.now();

  try {
    // Auth validation
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return errorResponse("Não autorizado", 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return errorResponse("Token inválido", 401);

    // Check role
    const sb = createServiceClient();
    const { data: profile } = await sb
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || !["secretaria_educacao", "desenvolvedor", "diretor"].includes(profile.role)) {
      return errorResponse("Permissão negada", 403);
    }

    // Parse body
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return errorResponse("schoolId (UUID) é obrigatório", 400);
    }
    const { schoolId } = parsed.data;

    // Check if school already provisioned
    const { data: existing } = await sb
      .from("spot_entities")
      .select("id")
      .eq("school_id", schoolId)
      .eq("entity_type", "school")
      .limit(1);

    if (existing && existing.length > 0) {
      return errorResponse("Escola já provisionada no Spot. Remova o mapeamento existente para reprovisionar.", 409);
    }

    // Fetch school + active classes
    const { data: school, error: schoolErr } = await sb
      .from("schools")
      .select("id, name")
      .eq("id", schoolId)
      .single();

    if (schoolErr || !school) return errorResponse("Escola não encontrada", 404);

    const { data: classes = [] } = await sb
      .from("classes")
      .select("id, name, shift, grade, education_level")
      .eq("school_id", schoolId)
      .eq("is_active", true)
      .order("name");

    const spotToken = Deno.env.get("SPOT_TOKEN");
    if (!spotToken) return errorResponse("SPOT_TOKEN não configurado", 500);

    // Create World in Spot
    const worldRes = await fetch("https://spotvirtual.com/api/world", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${spotToken}`,
      },
      body: JSON.stringify({ name: school.name }),
    });

    if (!worldRes.ok) {
      const errText = await worldRes.text();
      return errorResponse(`Erro ao criar World no Spot: ${errText}`, 502);
    }

    const worldData = await worldRes.json();
    const newWorldId = worldData.id || worldData.worldId || worldData.world_id;

    if (!newWorldId) {
      return errorResponse("Spot retornou resposta sem World ID", 502);
    }

    // Save school mapping
    await sb.from("spot_entities").insert({
      spot_world_id: newWorldId,
      spot_entity_id: newWorldId,
      school_id: schoolId,
      entity_type: "school",
    });

    // Create entities for each class
    const shiftColors: Record<string, string> = {
      Matutino: "#93c5fd",
      Vespertino: "#fcd34d",
      Noturno: "#c4b5fd",
      Integral: "#86efac",
    };

    let classesProvisioned = 0;
    const errors: string[] = [];

    for (const cls of classes || []) {
      try {
        const color = shiftColors[cls.shift] || "#93c5fd";
        const label = `${school.name} - ${cls.name}`;

        const entityRes = await fetch(
          `https://spotvirtual.com/api/world/${newWorldId}/entities`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${spotToken}`,
            },
            body: JSON.stringify({
              type: 2,
              label,
              color,
            }),
          }
        );

        if (!entityRes.ok) {
          const errText = await entityRes.text();
          errors.push(`Turma ${cls.name}: ${errText}`);
          continue;
        }

        const entityData = await entityRes.json();
        const entityId = entityData.id || entityData.entityId || entityData.entity_id;

        if (entityId) {
          await sb.from("spot_entities").insert({
            spot_world_id: newWorldId,
            spot_entity_id: entityId,
            school_id: schoolId,
            entity_type: "class",
          });
          classesProvisioned++;
        }
      } catch (e: any) {
        errors.push(`Turma ${cls.name}: ${e.message}`);
      }
    }

    const ms = Date.now() - start;
    return jsonResponse({
      traceId,
      ms,
      ts: new Date().toISOString(),
      worldId: newWorldId,
      schoolName: school.name,
      classesProvisioned,
      totalClasses: (classes || []).length,
      errors: errors.length,
      errorDetails: errors.length > 0 ? errors : undefined,
    });
  } catch (err: any) {
    return errorResponse(`Erro interno: ${err.message}`, 500);
  }
});
