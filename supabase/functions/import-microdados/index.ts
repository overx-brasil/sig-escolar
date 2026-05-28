import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const REQUIRED_FIELDS: Record<string, string[]> = {
  escolas: ["CO_ENTIDADE", "NO_ENTIDADE", "CO_MUNICIPIO", "SG_UF"],
  alunos: ["CO_PESSOA_FISICA", "NO_ALUNO", "DT_NASCIMENTO"],
  docentes: ["CO_PESSOA_FISICA", "NO_DOCENTE"],
  turmas: ["CO_TURMA", "NO_TURMA", "CO_ENTIDADE"],
};

const FIELD_MAPPINGS: Record<string, Record<string, string>> = {
  escolas: {
    CO_ENTIDADE: "inep_code",
    NO_ENTIDADE: "name",
    CO_MUNICIPIO: "municipality_code",
    NO_MUNICIPIO: "municipality_name",
    SG_UF: "state",
    TP_DEPENDENCIA: "admin_type",
    TP_LOCALIZACAO: "zone",
    CO_CEP: "cep",
    DS_ENDERECO: "address",
    NU_TELEFONE: "phone",
    IN_AGUA_POTAVEL: "has_water",
    IN_ENERGIA: "has_electricity",
    IN_ESGOTO: "has_sewage",
    IN_INTERNET: "has_internet",
    IN_BIBLIOTECA: "has_library",
    QT_SALAS_UTILIZADAS: "rooms_count",
  },
  alunos: {
    CO_PESSOA_FISICA: "inep_student_id",
    NO_ALUNO: "full_name",
    DT_NASCIMENTO: "birth_date",
    TP_SEXO: "gender",
    TP_COR_RACA: "race",
    TP_ZONA_RESIDENCIAL: "zone",
    IN_NECESSIDADE_ESPECIAL: "has_disability",
    IN_DEF_INTELECTUAL: "def_intelectual",
    IN_DEF_FISICA: "def_fisica",
    IN_DEF_AUDITIVA: "def_auditiva",
    IN_AUTISMO: "def_tea",
    IN_ALTAS_HABILIDADES: "def_altas_habilidades",
  },
  docentes: {
    CO_PESSOA_FISICA: "inep_teacher_id",
    NO_DOCENTE: "full_name",
    TP_SEXO: "gender",
    TP_ESCOLARIDADE: "education_level",
    CO_MUNICIPIO: "municipality_code",
  },
  turmas: {
    CO_TURMA: "inep_class_id",
    NO_TURMA: "name",
    CO_ENTIDADE: "school_inep_code",
    TP_ETAPA_ENSINO: "education_stage",
    TP_TIPO_TURMA: "class_type",
    NU_MATRICULAS: "enrollments_count",
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const { action, import_type, csv_data, import_id } = await req.json();

    if (action === "validate") {
      const lines = csv_data.split("\n").filter((l: string) => l.trim());
      if (lines.length < 2) {
        return jsonResponse({ valid: false, error: "Arquivo vazio ou sem dados" });
      }

      const separator = lines[0].includes("|") ? "|" : lines[0].includes(";") ? ";" : ",";
      const headers = lines[0].split(separator).map((h: string) => h.trim().replace(/"/g, ""));
      const required = REQUIRED_FIELDS[import_type] || [];
      const missing = required.filter((f) => !headers.includes(f));

      if (missing.length > 0) {
        return jsonResponse({
          valid: false,
          error: `Campos obrigatórios ausentes: ${missing.join(", ")}`,
          found_fields: headers,
          required_fields: required,
        });
      }

      const sampleRows = lines.slice(1, 6).map((line: string) => {
        const values = line.split(separator).map((v: string) => v.trim().replace(/"/g, ""));
        const row: Record<string, string> = {};
        headers.forEach((h: string, i: number) => { row[h] = values[i] || ""; });
        return row;
      });

      return jsonResponse({
        valid: true,
        total_rows: lines.length - 1,
        headers,
        sample: sampleRows,
        separator,
        mapping: FIELD_MAPPINGS[import_type] || {},
      });
    }

    if (action === "import") {
      const lines = csv_data.split("\n").filter((l: string) => l.trim());
      const separator = lines[0].includes("|") ? "|" : lines[0].includes(";") ? ";" : ",";
      const headers = lines[0].split(separator).map((h: string) => h.trim().replace(/"/g, ""));
      const mapping = FIELD_MAPPINGS[import_type] || {};

      let imported = 0;
      let errorCount = 0;
      const errors: any[] = [];

      // Create import log
      const { data: importLog } = await supabase.from("microdados_imports").insert({
        file_name: `microdados_${import_type}_${new Date().toISOString().split("T")[0]}`,
        import_type,
        total_rows: lines.length - 1,
        status: "processando",
        started_at: new Date().toISOString(),
      }).select().single();

      const rows = lines.slice(1);
      const batchSize = 100;

      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        const mappedRows = batch.map((line: string, idx: number) => {
          const values = line.split(separator).map((v: string) => v.trim().replace(/"/g, ""));
          const row: Record<string, any> = {};
          headers.forEach((h: string, j: number) => {
            const mappedKey = mapping[h];
            if (mappedKey) row[mappedKey] = values[j] || null;
          });
          row._row_index = i + idx + 2;
          return row;
        }).filter((r: any) => Object.keys(r).length > 1);

        // Store as indicators with source=inep
        for (const row of mappedRows) {
          try {
            await supabase.from("education_indicators").insert({
              source: "inep",
              indicator_name: `Microdado ${import_type}`,
              indicator_code: `inep_micro_${import_type}_${row.inep_code || row.inep_student_id || row.inep_teacher_id || row.inep_class_id || "unknown"}`,
              municipality_code: row.municipality_code || null,
              municipality_name: row.municipality_name || null,
              period: new Date().getFullYear().toString(),
              value: null,
              metadata: row,
            });
            imported++;
          } catch (e) {
            errorCount++;
            if (errors.length < 50) {
              errors.push({ row: row._row_index, error: e instanceof Error ? e.message : "Erro" });
            }
          }
        }
      }

      // Update import log
      if (importLog) {
        await supabase.from("microdados_imports").update({
          imported_rows: imported,
          error_rows: errorCount,
          status: errorCount > 0 && imported === 0 ? "erro" : "concluido",
          errors,
          completed_at: new Date().toISOString(),
        }).eq("id", importLog.id);
      }

      return jsonResponse({
        success: true,
        imported,
        errors: errorCount,
        error_details: errors.slice(0, 10),
        import_id: importLog?.id,
      });
    }

    if (action === "history") {
      const { data } = await supabase
        .from("microdados_imports")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      return jsonResponse({ imports: data || [] });
    }

    return jsonResponse({ error: "Invalid action" }, 400);
  } catch (err) {
    console.error("import-microdados error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
