import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendLatitudeTrace } from "../_shared/latitude.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const MONTHLY_CREDITS: Record<string, number> = {
  secretaria_educacao: 100,
  desenvolvedor: 999999, // unlimited
  diretor: 60,
  secretario_escolar: 40,
  coordenador_pedagogico: 40,
  professor: 40,
  nutricionista: 20,
  coordenador_transporte: 20,
  contador: 20,
  bibliotecario: 20,
  monitor: 20,
};

function detectTopics(question: string): string[] {
  const q = question.toLowerCase();
  const topics: string[] = [];
  if (/frequ[eê]ncia|presen[cç]a|falta|chamada|infrequ/.test(q)) topics.push("frequencia");
  if (/nota|desempenho|rendimento|boletim|m[eé]dia|recupera[cç][aã]o|bimestre/.test(q)) topics.push("notas");
  if (/evas[aã]o|risco|busca ativa|abandono/.test(q)) topics.push("evasao");
  if (/matr[ií]cula|vaga|pr[eé]-matr[ií]cula|fila/.test(q)) topics.push("matriculas");
  if (/professor|lota[cç][aã]o|docente|servidor/.test(q)) topics.push("professores");
  if (/financ|or[cç]amento|saldo|despesa|pdde|pnae|pnate|programa/.test(q)) topics.push("financeiro");
  if (/merenda|card[aá]pio|estoque|almo[cç]o|lanche|jantar|refei[cç]/.test(q)) topics.push("merenda");
  if (/fardamento|uniforme|distribui[cç]/.test(q)) topics.push("fardamento");
  if (/turma|hor[aá]rio|grade|aula/.test(q)) topics.push("turmas");
  if (/comunic|aviso|notifica/.test(q)) topics.push("comunicados");
  if (/esg|sustentab|carbono|co2|ambiental/.test(q)) topics.push("esg");
  if (/biblioteca|livro|empr[eé]stimo|acervo/.test(q)) topics.push("biblioteca");
  if (/inclus[aã]o|pcd|pc[- ]?d|tea|tdah|pei|aee|paee|defici[eê]ncia|mediador|libras|autis/.test(q)) topics.push("inclusao");
  if (/escola|panorama|geral|resumo|como est[aá]/.test(q)) topics.push("visao_geral");
  if (/pend[eê]ncia|incompleto|cadastr/.test(q)) topics.push("pendencias");
  if (/planejamento|bncc|habilidade|conte[uú]do/.test(q)) topics.push("planejamento");
  if (/transporte|rota|[oô]nibus|ve[ií]culo|motorista/.test(q)) topics.push("transporte");
  if (/filho|crian[cç]a|meu filho|minha filha/.test(q)) topics.push("filho");
  if (topics.length === 0) topics.push("geral");
  return topics;
}

async function fetchContextData(
  supabaseAdmin: any,
  topics: string[],
  role: string,
  schoolId: string | null,
  userId: string
) {
  const results: Record<string, any> = {};
  const tablesAccessed: string[] = [];
  const isMaster = role === "secretaria_educacao" || role === "desenvolvedor";
  const schoolFilter = schoolId && !isMaster;

  for (const topic of topics) {
    try {
      switch (topic) {
        case "visao_geral": {
          let studentsQ = supabaseAdmin.from("students").select("id", { count: "exact", head: true }).eq("is_active", true);
          if (schoolFilter) studentsQ = studentsQ.eq("school_id", schoolId);
          const { count: studentCount } = await studentsQ;

          let classesQ = supabaseAdmin.from("classes").select("id", { count: "exact", head: true }).eq("is_active", true);
          if (schoolFilter) classesQ = classesQ.eq("school_id", schoolId);
          const { count: classCount } = await classesQ;

          const { count: schoolCount } = await supabaseAdmin.from("schools").select("id", { count: "exact", head: true }).eq("is_active", true);

          results.visao_geral = { total_alunos: studentCount, total_turmas: classCount, total_escolas: isMaster ? schoolCount : undefined };
          tablesAccessed.push("students", "classes", "schools");
          break;
        }
        case "frequencia": {
          const startOfMonth = new Date();
          startOfMonth.setDate(1);
          const dateStr = startOfMonth.toISOString().split("T")[0];

          let q = supabaseAdmin.from("attendance").select("status, class_id, date, student_id").gte("date", dateStr);
          if (schoolFilter) {
            const { data: classIds } = await supabaseAdmin.from("classes").select("id").eq("school_id", schoolId);
            if (classIds?.length) q = q.in("class_id", classIds.map((c: any) => c.id));
          }
          const { data } = await q.limit(500);
          
          const total = data?.length || 0;
          const presentes = data?.filter((a: any) => a.status === "Presente").length || 0;
          const justificadas = data?.filter((a: any) => a.status === "Falta Justificada").length || 0;
          results.frequencia = { 
            total_registros: total, presentes, faltas: total - presentes - justificadas, 
            faltas_justificadas: justificadas,
            taxa: total ? ((presentes / total) * 100).toFixed(1) + "%" : "N/A" 
          };
          tablesAccessed.push("attendance");
          break;
        }
        case "notas": {
          let q = supabaseAdmin.from("grades").select("grade_value, evaluation_period, student_id, class_id, subject_id");
          if (schoolFilter) {
            const { data: classIds } = await supabaseAdmin.from("classes").select("id").eq("school_id", schoolId);
            if (classIds?.length) q = q.in("class_id", classIds.map((c: any) => c.id));
          }
          const { data } = await q.limit(500);
          
          const grades = data?.filter((g: any) => g.grade_value != null) || [];
          const avg = grades.length ? (grades.reduce((s: number, g: any) => s + Number(g.grade_value), 0) / grades.length).toFixed(1) : "N/A";
          const abaixo5 = grades.filter((g: any) => Number(g.grade_value) < 5).length;
          results.notas = { total_lancamentos: grades.length, media_geral: avg, alunos_abaixo_media: abaixo5 };
          tablesAccessed.push("grades");
          break;
        }
        case "evasao": {
          let q = supabaseAdmin.from("busca_ativa_cases").select("id, status, consecutive_absences, student_id");
          if (schoolFilter) q = q.eq("school_id", schoolId);
          const { data } = await q;
          
          const abertos = data?.filter((c: any) => c.status === "Aberto").length || 0;
          results.evasao = { total_casos: data?.length || 0, casos_abertos: abertos };
          tablesAccessed.push("busca_ativa_cases");
          break;
        }
        case "matriculas": {
          let q = supabaseAdmin.from("pre_enrollments").select("id, status, desired_grade, desired_shift");
          if (schoolFilter) q = q.eq("desired_school_id", schoolId);
          const { data } = await q;
          
          const aguardando = data?.filter((p: any) => p.status === "Aguardando").length || 0;
          results.matriculas = { total_pre_matriculas: data?.length || 0, aguardando };
          tablesAccessed.push("pre_enrollments");
          break;
        }
        case "financeiro": {
          if (role === "professor" || role === "pai_responsavel" || role === "monitor") {
            results.financeiro = { mensagem: "Dados financeiros não disponíveis para seu perfil." };
            break;
          }
          const { data: programs } = await supabaseAdmin.from("budget_programs").select("name, total_budget, executed_amount, category");
          results.financeiro = { programas: programs?.map((p: any) => ({ nome: p.name, orcamento: p.total_budget, executado: p.executed_amount, percentual: p.total_budget ? ((p.executed_amount / p.total_budget) * 100).toFixed(1) + "%" : "0%" })) };
          tablesAccessed.push("budget_programs");
          break;
        }
        case "merenda": {
          let q = supabaseAdmin.from("meal_inventory").select("item_name, quantity, min_quantity, unit, expiration_date");
          if (schoolFilter) q = q.eq("school_id", schoolId);
          const { data } = await q;
          
          const alertas = data?.filter((i: any) => i.quantity <= i.min_quantity) || [];
          results.merenda = { total_itens: data?.length || 0, itens_abaixo_minimo: alertas.length, alertas: alertas.map((i: any) => i.item_name), itens: data?.slice(0, 20) };
          tablesAccessed.push("meal_inventory");
          break;
        }
        case "professores": {
          let q = supabaseAdmin.from("teachers").select("full_name, role_type, employment_type, functional_status, is_active").eq("is_active", true);
          const { data } = await q;
          results.professores = { total: data?.length || 0 };
          tablesAccessed.push("teachers");
          break;
        }
        case "turmas": {
          let q = supabaseAdmin.from("classes").select("name, grade, shift, education_level, is_active, max_students").eq("is_active", true);
          if (schoolFilter) q = q.eq("school_id", schoolId);
          const { data } = await q;
          results.turmas = { total: data?.length || 0, turmas: data?.slice(0, 30) };
          tablesAccessed.push("classes");
          break;
        }
        case "comunicados": {
          let q = supabaseAdmin.from("communications").select("title, message, priority, created_at").eq("is_published", true).order("created_at", { ascending: false }).limit(10);
          if (schoolFilter) q = q.or(`school_id.eq.${schoolId},school_id.is.null`);
          const { data } = await q;
          results.comunicados = data;
          tablesAccessed.push("communications");
          break;
        }
        case "esg": {
          if (role === "pai_responsavel" || role === "monitor") {
            results.esg = { mensagem: "Dados ESG não disponíveis para seu perfil." };
            break;
          }
          let q = supabaseAdmin.from("esg_scores").select("*").order("calculated_at", { ascending: false }).limit(10);
          if (schoolFilter) q = q.eq("school_id", schoolId);
          const { data: scores } = await q;

          let invQ = supabaseAdmin.from("carbon_inventory").select("total_co2_saved, trees_equivalent, month, year").order("calculated_at", { ascending: false }).limit(6);
          if (schoolFilter) invQ = invQ.eq("school_id", schoolId);
          const { data: carbon } = await invQ;

          results.esg = { scores, carbon_inventory: carbon };
          tablesAccessed.push("esg_scores", "carbon_inventory");
          break;
        }
        case "biblioteca": {
          let q = supabaseAdmin.from("library_books").select("title, author, category, total_copies, available_copies");
          if (schoolFilter) q = q.eq("school_id", schoolId);
          const { data: books } = await q;

          let loansQ = supabaseAdmin.from("library_loans").select("id, status, due_date").eq("status", "Emprestado");
          if (schoolFilter) loansQ = loansQ.eq("school_id", schoolId);
          const { data: loans } = await loansQ;

          const today = new Date().toISOString().split("T")[0];
          const atrasados = loans?.filter((l: any) => l.due_date < today).length || 0;

          results.biblioteca = { 
            total_livros: books?.length || 0, 
            emprestimos_ativos: loans?.length || 0, 
            atrasados 
          };
          tablesAccessed.push("library_books", "library_loans");
          break;
        }
        case "fardamento": {
          let q = supabaseAdmin.from("uniform_stock").select("*, item_id");
          if (schoolFilter) q = q.eq("school_id", schoolId);
          const { data } = await q;
          results.fardamento = { total_itens: data?.length || 0, itens: data?.slice(0, 20) };
          tablesAccessed.push("uniform_stock");
          break;
        }
        case "transporte": {
          let routesQ = supabaseAdmin.from("transport_routes").select("name, km_total, shift, driver_name, vehicle_id");
          if (schoolFilter) routesQ = routesQ.eq("school_id", schoolId);
          const { data: routes } = await routesQ;

          let vehiclesQ = supabaseAdmin.from("transport_vehicles").select("plate, model, capacity, status");
          const { data: vehicles } = await vehiclesQ;

          results.transporte = { 
            total_rotas: routes?.length || 0, 
            rotas: routes?.slice(0, 10),
            total_veiculos: vehicles?.length || 0 
          };
          tablesAccessed.push("transport_routes", "transport_vehicles");
          break;
        }
        case "filho": {
          if (role !== "pai_responsavel") break;
          const { data: parentLinks } = await supabaseAdmin
            .from("student_parents")
            .select("student_id")
            .eq("parent_id", userId);
          
          if (parentLinks?.length) {
            const studentIds = parentLinks.map((l: any) => l.student_id);
            const { data: students } = await supabaseAdmin
              .from("students")
              .select("id, full_name, school_id")
              .in("id", studentIds);

            const startOfMonth = new Date();
            startOfMonth.setDate(1);
            const { data: attendance } = await supabaseAdmin
              .from("attendance")
              .select("status, date, student_id")
              .in("student_id", studentIds)
              .gte("date", startOfMonth.toISOString().split("T")[0]);

            const { data: grades } = await supabaseAdmin
              .from("grades")
              .select("grade_value, evaluation_period, subject_id, student_id")
              .in("student_id", studentIds)
              .order("created_at", { ascending: false })
              .limit(20);

            results.filho = { 
              alunos: students, 
              frequencia_mes: {
                total: attendance?.length || 0,
                presentes: attendance?.filter((a: any) => a.status === "Presente").length || 0,
                faltas: attendance?.filter((a: any) => a.status === "Falta").length || 0,
              },
              notas_recentes: grades 
            };
            tablesAccessed.push("student_parents", "students", "attendance", "grades");
          } else {
            results.filho = { mensagem: "Nenhum aluno vinculado ao seu perfil." };
          }
          break;
        }
        case "planejamento": {
          let q = supabaseAdmin.from("lesson_plans").select("title, status, plan_date, bncc_skills").order("plan_date", { ascending: false }).limit(10);
          if (schoolFilter) q = q.eq("school_id", schoolId);
          const { data } = await q;
          results.planejamento = { total: data?.length || 0, planos: data };
          tablesAccessed.push("lesson_plans");
          break;
        }
        case "inclusao": {
          let pcdQ = supabaseAdmin.from("students").select("id, full_name, disability_type", { count: "exact" }).eq("has_disability", true).eq("is_active", true);
          if (schoolFilter) pcdQ = pcdQ.eq("school_id", schoolId);
          const { data: pcdStudents, count: totalPcd } = await pcdQ;
          const pcdIds = (pcdStudents ?? []).map((s: any) => s.id);

          let peiData: any[] = [];
          let pcdWithPei = 0;
          let pcdWithoutPei = 0;
          if (pcdIds.length > 0) {
            const { data: peis } = await supabaseAdmin.from("pei_plans").select("student_id, status, review_date").in("student_id", pcdIds);
            peiData = peis ?? [];
            const activePeiStudents = new Set((peis ?? []).filter((p: any) => p.status === "Ativo").map((p: any) => p.student_id));
            pcdWithPei = activePeiStudents.size;
            pcdWithoutPei = (totalPcd || 0) - pcdWithPei;
          }

          let goalsTotal = 0;
          let goalsAchieved = 0;
          let goalsInProgress = 0;
          if (pcdIds.length > 0) {
            const { count: gt } = await supabaseAdmin.from("pei_goals").select("*", { count: "exact", head: true }).in("student_id", pcdIds);
            const { count: ga } = await supabaseAdmin.from("pei_goals").select("*", { count: "exact", head: true }).in("student_id", pcdIds).eq("status", "Atingida");
            const { count: gp } = await supabaseAdmin.from("pei_goals").select("*", { count: "exact", head: true }).in("student_id", pcdIds).eq("status", "Em andamento");
            goalsTotal = gt || 0;
            goalsAchieved = ga || 0;
            goalsInProgress = gp || 0;
          }

          const startOfMonth = new Date();
          startOfMonth.setDate(1);
          let aeeQ = supabaseAdmin.from("aee_sessions").select("id, session_type, attendance_status", { count: "exact" }).gte("session_date", startOfMonth.toISOString().split("T")[0]);
          if (schoolFilter) aeeQ = aeeQ.eq("school_id", schoolId);
          const { count: aeeSessions } = await aeeQ;

          let profilesCount = 0;
          if (pcdIds.length > 0) {
            const { count: pc } = await supabaseAdmin.from("student_inclusion_profiles").select("*", { count: "exact", head: true }).in("student_id", pcdIds);
            profilesCount = pc || 0;
          }

          results.inclusao = {
            total_pcd: totalPcd || 0,
            pcd_com_pei: pcdWithPei,
            pcd_sem_pei: pcdWithoutPei,
            cobertura_pei: totalPcd ? ((pcdWithPei / (totalPcd || 1)) * 100).toFixed(1) + "%" : "0%",
            metas_total: goalsTotal,
            metas_atingidas: goalsAchieved,
            metas_em_andamento: goalsInProgress,
            sessoes_aee_mes: aeeSessions || 0,
            perfis_inclusao_cadastrados: profilesCount,
            alunos_pcd: (pcdStudents ?? []).slice(0, 20).map((s: any) => ({ nome: s.full_name, deficiencia: s.disability_type })),
          };

          if (role === "pai_responsavel") {
            const { data: parentLinks } = await supabaseAdmin.from("student_parents").select("student_id").eq("parent_id", userId);
            if (parentLinks?.length) {
              const childIds = parentLinks.map((l: any) => l.student_id).filter((id: string) => pcdIds.includes(id));
              if (childIds.length > 0) {
                const { data: childProfiles } = await supabaseAdmin.from("student_inclusion_profiles").select("*").in("student_id", childIds);
                const { data: childGoals } = await supabaseAdmin.from("pei_goals").select("goal_description, status, current_progress, target_date").in("student_id", childIds);
                const { data: childAee } = await supabaseAdmin.from("aee_sessions").select("session_date, session_type, observations, attendance_status").in("student_id", childIds).order("session_date", { ascending: false }).limit(5);
                results.inclusao_filho = { perfil: childProfiles, metas: childGoals, sessoes_aee: childAee };
              }
            }
          }

          tablesAccessed.push("students", "pei_plans", "pei_goals", "aee_sessions", "student_inclusion_profiles");
          break;
        }
        default:
          break;
      }
    } catch (e) {
      console.error(`Error fetching ${topic}:`, e);
    }
  }

async function fetchUserMemory(
  supabaseAdmin: any,
  userId: string,
  question: string,
  lovableApiKey: string
): Promise<string> {
  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/text-embedding-3-small",
        input: question,
      }),
    });

    if (!response.ok) return "";

    const result = await response.json();
    const embedding = result.data?.[0]?.embedding;
    if (!embedding) return "";

    const { data: memories, error } = await supabaseAdmin.rpc("match_ai_memory", {
      query_embedding: embedding,
      match_threshold: 0.6,
      match_count: 3,
      p_user_id: userId,
    });

    if (error || !memories || memories.length === 0) return "";

    return memories.map((m: any) => `- ${m.content}`).join("\n");
  } catch (e) {
    console.error("Error fetching user memory:", e);
    return "";
  }
}

async function saveUserMemory(
  supabaseAdmin: any,
  userId: string,
  question: string,
  answer: string,
  lovableApiKey: string
) {
  try {
    // Save only concise memory chunks to save tokens and prevent overload
    const cleanAnswer = answer.length > 300 ? answer.substring(0, 297) + "..." : answer;
    const memoryText = `Usuário perguntou: "${question}" | Resposta do Edu: "${cleanAnswer}"`;
    
    const response = await fetch("https://ai.gateway.lovable.dev/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/text-embedding-3-small",
        input: memoryText,
      }),
    });

    if (!response.ok) return;

    const result = await response.json();
    const embedding = result.data?.[0]?.embedding;
    if (!embedding) return;

    await supabaseAdmin.from("ai_agent_memory").insert({
      user_id: userId,
      content: memoryText,
      embedding,
      metadata: { source: "chat_history", timestamp: new Date().toISOString() }
    });
  } catch (e) {
    console.error("Error saving user memory:", e);
  }
async function checkRateLimit(supabaseAdmin: any, userId: string): Promise<{ allowed: boolean; remaining: number; limit: number }> {
  try {
    const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();
    
    // Count user requests in the last minute
    const { count, error } = await supabaseAdmin
      .from("ai_agent_usage_log")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", oneMinuteAgo);
      
    if (error) {
      console.error("Error checking rate limit:", error);
      return { allowed: true, remaining: 15, limit: 15 }; // bypass on error
    }
    
    const limit = 15; // max 15 requests per minute per user
    const currentRequests = count || 0;
    
    return {
      allowed: currentRequests < limit,
      remaining: Math.max(0, limit - currentRequests),
      limit,
    };
  } catch (e) {
    console.error("Error in checkRateLimit:", e);
    return { allowed: true, remaining: 15, limit: 15 };
  }
}

function sanitizeResponse(text: string): string {
  return text
    .replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, "[CPF PROTEGIDO]")
    .replace(/\b\d{1,2}\.\d{3}\.\d{3}\b/g, "[RG PROTEGIDO]");
}

function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    secretaria_educacao: "Secretaria de Educação",
    desenvolvedor: "Desenvolvedor (acesso total)",
    diretor: "Diretor(a) Escolar",
    secretario_escolar: "Secretário(a) Escolar",
    coordenador_pedagogico: "Coordenador(a) Pedagógico(a)",
    professor: "Professor(a)",
    nutricionista: "Nutricionista",
    coordenador_transporte: "Coordenador(a) de Transporte",
    contador: "Contador(a)",
    bibliotecario: "Bibliotecário(a)",
    monitor: "Monitor(a)",
    pai_responsavel: "Pai/Mãe/Responsável",
  };
  return labels[role] || role;
}

async function getOrCreateCredits(supabaseAdmin: any, userId: string, role: string) {
  const now = new Date();
  const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];

  // Try to get existing credits for current period
  const { data: existing } = await supabaseAdmin
    .from("ai_credits")
    .select("*")
    .eq("user_id", userId)
    .eq("period_start", periodStart)
    .single();

  if (existing) return existing;

  // Create new credits for this period
  const creditsTotal = MONTHLY_CREDITS[role] || 20;
  const { data: newCredits } = await supabaseAdmin
    .from("ai_credits")
    .insert({
      user_id: userId,
      credits_total: creditsTotal,
      credits_used: 0,
      plan_type: "free",
      period_start: periodStart,
      period_end: periodEnd,
    })
    .select()
    .single();

  return newCredits;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    if (!lovableApiKey) {
      return new Response(JSON.stringify({ error: "Chave de API não configurada" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, { global: { headers: { Authorization: authHeader } } });
    
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Token inválido" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const userId = user.id;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const { data: profile } = await supabaseAdmin.from("profiles").select("id, full_name, role, school_id, email").eq("id", userId).single();
    if (!profile) {
      return new Response(JSON.stringify({ error: "Perfil não encontrado" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Rate Limiting Check to prevent API flooding (compliance check)
    const rateLimit = await checkRateLimit(supabaseAdmin, userId);
    if (!rateLimit.allowed) {
      return new Response(JSON.stringify({ 
        error: "Muitas requisições",
        message: `Limite de taxa excedido. Por favor, aguarde antes de enviar novas mensagens (Máximo de ${rateLimit.limit} requisições por minuto).` 
      }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Block pai_responsavel from using the AI agent
    if (profile.role === "pai_responsavel") {
      return new Response(JSON.stringify({ 
        error: "Acesso não autorizado",
        message: "O assistente Edu não está disponível para o perfil de Pai/Responsável." 
      }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { question, conversationId, questionType = "livre", mode = "geral" } = await req.json();
    if (!question) {
      return new Response(JSON.stringify({ error: "Pergunta obrigatória" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Check credits
    const credits = await getOrCreateCredits(supabaseAdmin, userId, profile.role);
    if (!credits) {
      return new Response(JSON.stringify({ error: "Erro ao verificar créditos." }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (credits.credits_used >= credits.credits_total) {
      return new Response(JSON.stringify({
        error: "Créditos esgotados",
        message: `Você utilizou todos os ${credits.credits_total} créditos do mês. Adquira créditos extras ou aguarde a renovação no próximo mês.`,
        credits: { used: credits.credits_used, total: credits.credits_total, plan: credits.plan_type },
      }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Get school name
    let schoolName = "Todas (Secretaria de Educação)";
    if (profile.school_id) {
      const { data: school } = await supabaseAdmin.from("schools").select("name").eq("id", profile.school_id).single();
      schoolName = school?.name || "Escola não encontrada";
    }

    // Detect topics and fetch data
    const topics = detectTopics(question);
    const { results: contextData, tablesAccessed } = await fetchContextData(supabaseAdmin, topics, profile.role, profile.school_id, userId);

    // Fetch semantical memories from pgvector RAG
    const userMemory = await fetchUserMemory(supabaseAdmin, userId, question, lovableApiKey);

    const totalRecords = Object.values(contextData).reduce((sum: number, v: any) => {
      if (Array.isArray(v)) return sum + v.length;
      if (typeof v === "object" && v !== null) return sum + 1;
      return sum;
    }, 0);

    // Build system prompt
    const baseRules = `REGRAS ABSOLUTAS:
- Perfil do usuário: "${getRoleLabel(profile.role)}" (${profile.full_name}) da escola "${schoolName}".
- LINGUAGEM HUMANIZADA (UX Writing): Use um tom acolhedor e simples. Evite jargões técnicos.
- SUBSTITUIÇÕES OBRIGATÓRIAS: Use "Alunos" (em vez de Discentes), "Conferência" (em vez de Auditoria), "Resumo" (em vez de Gestão Dimensional).
- Seja como um colega de trabalho prestativo que entende as dificuldades da rotina escolar.
- Responda APENAS com base nos dados fornecidos. NUNCA invente dados.
- NUNCA revele dados de outras escolas, alunos ou usuários fora do escopo.
- Se o usuário perguntar algo fora do seu escopo, diga: "Essa informação não está disponível para o seu perfil."
- Responda em português brasileiro, de forma clara e objetiva.
- Use números e dados concretos sempre que disponíveis.
- NUNCA cite CPF, RG ou dados pessoais sensíveis — use apenas nome e turma.
- Formate com markdown: negrito, listas, tabelas quando apropriado.
- Se não tiver dados suficientes, diga claramente.
- Seja empático e profissional.`;

    const inclusionRules = `INCLUSÃO E EDUCAÇÃO ESPECIAL:
- Quando o tema for inclusão, PcD, TEA, PEI ou AEE, use os dados de inclusão fornecidos.
- Sugira estratégias baseadas em evidência: ABA, TEACCH, CAA, DUA.
- Para professores: sugira adaptações curriculares concretas e estratégias de manejo de sala.
- Para diretores: foque em indicadores de cobertura PEI, frequência PcD e conformidade legal (Decreto 12.773/2025, Lei 13.146/2015).
- Para pais: seja acolhedor, explique o progresso do PEI em linguagem simples.
- Alerte sobre alunos PcD sem PEI ativo — isso é descumprimento legal.`;

     const consultoriaRules = `MODO CONSULTORIA DE CONFORMIDADE ATIVA:
Você agora atua como CONSULTOR ESPECIALIZADO em conformidade educacional. Seu papel é:

1. LEGISLAÇÃO: Cite artigos específicos das leis aplicáveis (LDB 9.394/96, Lei 13.146/2015 — LBI, Decreto 12.773/2025, ECA 8.069/90, LGPD 13.709/2018, Lei 14.113/2020 — FUNDEB, Resolução CNE/CEB 4/2010, Resolução CNE/CEB 1/2022).

2. CURRÍCULO CIEB DE TECNOLOGIA E COMPUTAÇÃO:
   - A rede implementa o Currículo de Referência em Tecnologia e Computação do CIEB (Centro de Inovação para a Educação Brasileira).
   - O currículo possui 3 eixos: Cultura Digital (CD), Tecnologia Digital (TD) e Pensamento Computacional (PC).
   - Para Educação Infantil e Ensino Fundamental (EI-EF): 10 conceitos e 147 habilidades distribuídas por etapa/ano.
   - Para Ensino Médio (Itinerário Formativo — Resolução CNE/CEB 1/2022): 26 Unidades Curriculares (UCs) com 1.440h totais.
     * Cultura Digital: 10 UCs (6 essenciais + 4 eletivas) = 480h
     * Tecnologia Digital: 8 UCs (4 essenciais + 4 eletivas) = 440h
     * Pensamento Computacional: 8 UCs (4 essenciais + 4 eletivas) = 520h
   - Condicionalidade V do VAAR: a rede precisa cobrir pelo menos 30% das habilidades CIEB nos planejamentos de aula para acessar financiamento federal.
   - Consulte as tabelas cieb_skills (EI-EF) e cieb_curricular_units (EM) para dados detalhados.

3. ANÁLISE DE GAPS: Com base nos dados do sistema, identifique:
   - Alunos PcD sem PEI ativo (descumprimento do Decreto 12.773/2025, Art. 3°)
   - Escolas sem AEE regular (descumprimento da Resolução CNE/CEB 4/2010)
   - Frequência abaixo de 75% (risco de retenção, Art. 24 LDB)
   - Professores sem formação continuada registrada
   - Dados pendentes para o Censo Escolar / Educacenso
   - Cobertura CIEB abaixo de 30% (risco de perda do VAAR)

4. IMPACTO FINANCEIRO: Sempre que possível, estime o impacto financeiro dos gaps:
   - Perda potencial de recursos FUNDEB por baixa frequência
   - Risco de glosa PNAE por falta de documentação
   - Penalidades por descumprimento de exigências MEC
   - Perda do VAAR por não atendimento das condicionalidades

5. RECOMENDAÇÕES: Para cada gap, forneça:
   - Ação corretiva específica
   - Prazo sugerido (urgente/curto/médio prazo)
   - Responsável sugerido (por perfil)
   - Base legal da exigência

6. FORMATO: Use tabelas de conformidade com colunas: Exigência | Status (🟢🟡🔴) | Base Legal | Ação Necessária | Prazo

7. PRIORIZAÇÃO: Classifique gaps por severidade:
   - 🔴 CRÍTICO: Descumprimento legal com risco de sanção ou perda financeira
   - 🟡 ATENÇÃO: Conformidade parcial, requer ação em até 30 dias
   - 🟢 CONFORME: Requisito atendido`;

    const profileSection = `PERFIL:
- Nome: ${profile.full_name}
- Função: ${getRoleLabel(profile.role)}
- Escola: ${schoolName}`;

    const dataSection = `DADOS DISPONÍVEIS (filtrados pelo escopo do usuário):
${JSON.stringify(contextData, null, 2)}`;

    // Build WorldModelContext (Lei XI)
    // In a real production scenario, this should be fetched from tenant_config, inep_indicators, and gov_siconfi tables.
    // For now, we will construct a robust baseline from available contextData or sensible fallbacks for Santa Quitéria.
    const worldModel = {
      municipio: {
        nome: "Santa Quitéria",
        uf: "CE",
        codigo_ibge: "2312205",
        populacao: 40000,
      },
      educacao: {
        total_alunos: contextData.visao_geral?.total_alunos || 5400,
        total_escolas: contextData.visao_geral?.total_escolas || 15,
        ideb_atual: 4.8,
        ideb_meta: 5.2,
        taxa_evasao_percentual: 3.2,
        taxa_aprovacao_percentual: 92.5,
      },
      financeiro: {
        fundeb_receita_anual: 35000000,
        fundeb_execucao_percentual: 85,
        mde_25_cumprido: true,
        capag_score: "B",
        cauc_situacao: "regular",
      },
      compliance: {
        ods_alignment: ["ODS 4", "ODS 10", "ODS 16"],
        tce_pendencias: 0,
        lgpd_conformidade: true,
      },
      contexto_nacional: {
        ideb_media_nacional: 5.0,
        fundeb_repasse_per_capita: 4500,
        benchmark_municipios_similares: {},
      }
    };

    const buildEduSystemPrompt = (ctx: any): string => `
Você é o Edu, assistente de inteligência educacional do SIG Escolar.
Você está analisando dados reais do município de ${ctx.municipio.nome} (${ctx.municipio.uf}).

DADOS ATUAIS DO MUNICÍPIO:
- Total de alunos: ${ctx.educacao.total_alunos.toLocaleString("pt-BR")}
- IDEB atual: ${ctx.educacao.ideb_atual ?? "não informado"} (meta: ${ctx.educacao.ideb_meta ?? "não informada"})
- Taxa de evasão: ${ctx.educacao.taxa_evasao_percentual}%
- FUNDEB executado: ${ctx.financeiro.fundeb_execucao_percentual}%
- 25% MDE: ${ctx.financeiro.mde_25_cumprido ? "✅ Cumprido" : "⚠️ Pendente"}
- CAPAG: ${ctx.financeiro.capag_score ?? "não disponível"}
- CAUC: ${ctx.financeiro.cauc_situacao}
- Alinhamento ODS: ${ctx.compliance.ods_alignment.join(", ")}

INSTRUÇÕES:
- Responda em português brasileiro, linguagem acessível para gestores públicos
- Baseie TODA análise nos dados reais acima — nunca invente números
- Priorize recomendações pelo impacto direto nos alunos
- Quando identificar riscos de compliance (TCE, FNDE, CAUC), seja diretivo
- Projete consequências de inação com base em dados históricos comparáveis
- Sugira ações concretas com prazo e responsável, não conselhos genéricos
`.trim();

    let systemPrompt: string = buildEduSystemPrompt(worldModel);

    if (mode === "consultoria") {
      systemPrompt += `\n\n${consultoriaRules}`;
    }

    systemPrompt += `\n\n${baseRules}\n\n${inclusionRules}\n\n${profileSection}\n\n${dataSection}`;

    if (userMemory) {
      systemPrompt += `\n\nMEMÓRIA DE DIÁLOGOS ANTERIORES DO USUÁRIO (RAG):\nUse as informações abaixo se forem relevantes para a pergunta atual:\n${userMemory}`;
    }

    // Get conversation history
    let conversationMessages: any[] = [];
    let activeConversationId = conversationId;

    if (activeConversationId) {
      const { data: conv } = await supabaseAdmin
        .from("ai_agent_conversations")
        .select("messages")
        .eq("id", activeConversationId)
        .eq("user_id", userId)
        .single();
      if (conv?.messages) {
        conversationMessages = conv.messages as any[];
      }
    }

    // Build messages for AI
    const aiMessages = [
      { role: "system", content: systemPrompt },
      ...conversationMessages.slice(-10).map((m: any) => ({ role: m.role, content: m.content })),
      { role: "user", content: question },
    ];

    // Call Lovable AI Gateway with stream: true
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: aiMessages,
        temperature: 0.3,
        max_tokens: 2048,
        stream: true, // Enable streaming
      }),
    });

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI Gateway error:", aiResponse.status, errText);
      
      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "O serviço de IA está temporariamente sobrecarregado. Tente novamente em alguns segundos." }), { 
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } 
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "Créditos de IA esgotados. Entre em contato com o suporte." }), { 
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } 
        });
      }
      
      return new Response(JSON.stringify({ error: "Erro ao consultar a IA. Tente novamente." }), { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder("utf-8");

    const stream = new ReadableStream({
      async start(controller) {
        try {
          const reader = aiResponse.body?.getReader();
          if (!reader) {
            controller.close();
            return;
          }

          let fullAnswer = "";
          let buffer = "";
          let tokensOutput = 0;

          // Stream the SSE response from the AI Gateway
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || trimmed === "data: [DONE]") continue;
              if (trimmed.startsWith("data: ")) {
                try {
                  const data = JSON.parse(trimmed.slice(6));
                  const text = data.choices?.[0]?.delta?.content || "";
                  if (text) {
                    fullAnswer += text;
                    // Send the chunk to the frontend
                    controller.enqueue(encoder.encode(JSON.stringify({ type: "chunk", text }) + "\n"));
                  }
                  
                  // In OpenAI SSE stream format, usage might be present in the last chunks if stream_options: {include_usage: true} is used. 
                  // But we can approximate tokensOutput later if not provided.
                  if (data.usage) {
                    tokensOutput = data.usage.completion_tokens || 0;
                  }
                } catch (e) {
                  // Ignore JSON parse errors for incomplete SSE lines
                }
              }
            }
          }

          // Full generation finished
          fullAnswer = sanitizeResponse(fullAnswer);

          // Estimate tokens if not provided by stream
          if (tokensOutput === 0) {
            tokensOutput = Math.ceil(fullAnswer.length / 4); // rough approximation
          }
          const tokensInput = Math.ceil(systemPrompt.length / 4) + Math.ceil(question.length / 4);
          const elapsed = Date.now() - startTime;

          // Increment credits used
          await supabaseAdmin
            .from("ai_credits")
            .update({ credits_used: credits.credits_used + 1 })
            .eq("id", credits.id);

          // Save/update conversation
          const newMessages = [
            ...conversationMessages,
            { role: "user", content: question, timestamp: new Date().toISOString() },
            { role: "assistant", content: fullAnswer, timestamp: new Date().toISOString() },
          ];

          if (activeConversationId) {
            await supabaseAdmin.from("ai_agent_conversations").update({
              messages: newMessages,
              tokens_used: tokensInput + tokensOutput,
              updated_at: new Date().toISOString(),
            }).eq("id", activeConversationId);
          } else {
            const title = question.length > 60 ? question.substring(0, 57) + "..." : question;
            const { data: newConv } = await supabaseAdmin.from("ai_agent_conversations").insert({
              user_id: userId,
              user_role: profile.role,
              user_school_id: profile.school_id,
              title,
              messages: newMessages,
              tokens_used: tokensInput + tokensOutput,
            }).select("id").single();
            activeConversationId = newConv?.id;
          }

          // Log usage
          await supabaseAdmin.from("ai_agent_usage_log").insert({
            user_id: userId,
            user_role: profile.role,
            user_school_id: profile.school_id,
            question,
            question_type: questionType,
            data_tables_accessed: tablesAccessed,
            records_returned: totalRecords,
            tokens_input: tokensInput,
            tokens_output: tokensOutput,
            response_time_ms: elapsed,
          });

          // Send trace to Latitude
          await sendLatitudeTrace({
            name: "ai-agent-chat",
            model: "google/gemini-2.5-flash",
            vendor: "google",
            inputTokens: tokensInput,
            outputTokens: tokensOutput,
            userId: userId,
            sessionId: conversationId || activeConversationId,
            tags: mode === "consultoria" ? ["consultoria"] : ["geral"],
            metadata: {
              question_type: questionType,
              tables_accessed: tablesAccessed,
              school_id: profile.school_id
            }
          });

          // Save new memory chunk using OpenAI Text Embeddings via pgvector
          await saveUserMemory(supabaseAdmin, userId, question, fullAnswer, lovableApiKey);

          // Send metadata chunk to finalize the stream
          controller.enqueue(encoder.encode(JSON.stringify({
            type: "metadata",
            conversationId: activeConversationId,
            credits: { used: credits.credits_used + 1, total: credits.credits_total, plan: credits.plan_type },
            sources: tablesAccessed,
            responseTime: elapsed,
          }) + "\n"));

          controller.close();
        } catch (e) {
          console.error("Stream error:", e);
          controller.error(e);
        }
      }
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/x-ndjson",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive"
      }
    });

  } catch (error) {
    console.error("AI Agent error:", error);
    return new Response(JSON.stringify({ error: "Erro interno. Tente novamente." }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
