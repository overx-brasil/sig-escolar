import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Token inválido" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, email, role, full_name")
      .eq("id", user.id)
      .single();

    if (!profile) {
      return new Response(JSON.stringify({ error: "Perfil não encontrado" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (profile.role !== "pai_responsavel" && profile.role !== "desenvolvedor") {
      return new Response(
        JSON.stringify({ error: "Acesso restrito a pais/responsáveis" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse body
    let body: any = {};
    try { body = await req.json(); } catch { /* no body */ }

    let guardianEmail = profile.email;
    if (profile.role === "desenvolvedor" && body?.guardian_email) {
      guardianEmail = body.guardian_email;
    }

    // ═══ BUSCAR FILHOS ═══
    // Prioridade 1: parent_student_access
    // Prioridade 2: fallback por guardian_email
    let allStudents: any[] = [];

    if (profile.role !== "desenvolvedor") {
      const { data: links } = await supabaseAdmin
        .from("parent_student_access")
        .select("student_id, relationship, students(id, full_name, is_active, guardian_name, guardian_email, has_disability, disability_type)")
        .eq("parent_id", profile.id);

      if (links && links.length > 0) {
        allStudents = links
          .map((l: any) => l.students)
          .filter((s: any) => s && s.is_active);
      }
    }

    // Fallback: guardian_email
    if (allStudents.length === 0) {
      const { data: emailStudents } = await supabaseAdmin
        .from("students")
        .select("id, full_name, is_active, guardian_name, guardian_email, has_disability, disability_type")
        .eq("guardian_email", guardianEmail)
        .eq("is_active", true);
      allStudents = emailStudents || [];

      // Auto-link para próximas vezes
      if (allStudents.length > 0 && profile.role === "pai_responsavel") {
        for (const s of allStudents) {
          await supabaseAdmin
            .from("parent_student_access")
            .upsert({ parent_id: profile.id, student_id: s.id, relationship: "responsavel", verified: true }, { onConflict: "parent_id,student_id" });
        }
      }
    }

    if (allStudents.length === 0) {
      return new Response(
        JSON.stringify({
          children: [],
          student: null, grades: [], attendance: { frequency: 0, monthAbsences: 0, total: 0 },
          communications: [], events: [], inclusion: null,
          message: "Nenhum aluno vinculado ao seu e-mail.",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Children list para o seletor
    const childrenList: { id: string; full_name: string }[] = allStudents.map((s: any) => ({
      id: s.id,
      full_name: s.full_name,
    }));

    // Selecionar qual filho carregar dados
    const selectedStudentId = body?.student_id;
    const student = selectedStudentId
      ? allStudents.find((s: any) => s.id === selectedStudentId) || allStudents[0]
      : allStudents[0];

    // ═══ ENROLLMENT ═══
    const { data: enrollments } = await supabaseAdmin
      .from("enrollments")
      .select("id, class_id, academic_year, status, classes(id, name, grade, shift, schools(name))")
      .eq("student_id", student.id)
      .eq("status", "Matriculado")
      .order("academic_year", { ascending: false })
      .limit(1);

    const enrollment = enrollments?.[0] as any;
    const classId = enrollment?.class_id;
    const className = enrollment?.classes?.name || "—";
    const schoolName = enrollment?.classes?.schools?.name || "Escola Municipal";

    // Enrich children list with className
    const childrenEnriched: { id: string; full_name: string; className: string }[] = [];
    for (const child of childrenList) {
      if (child.id === student.id) {
        childrenEnriched.push({ ...child, className });
      } else {
        const { data: ce } = await supabaseAdmin
          .from("enrollments")
          .select("classes(name)")
          .eq("student_id", child.id)
          .eq("status", "Matriculado")
          .order("academic_year", { ascending: false })
          .limit(1);
        childrenEnriched.push({ ...child, className: (ce?.[0] as any)?.classes?.name || "—" });
      }
    }

    // ═══ GRADES ═══
    let grades: { name: string; grade: number }[] = [];
    if (classId) {
      const { data: gradeData } = await supabaseAdmin
        .from("grades")
        .select("grade_value, subjects(name)")
        .eq("student_id", student.id)
        .eq("class_id", classId);
      if (gradeData) {
        const bySubject: Record<string, { name: string; grade: number }> = {};
        gradeData.forEach((g: any) => {
          const name = g.subjects?.name;
          if (name && g.grade_value != null) bySubject[name] = { name, grade: g.grade_value };
        });
        grades = Object.values(bySubject);
      }
    }

    // ═══ ATTENDANCE ═══
    let attendanceStats = { frequency: 0, monthAbsences: 0, total: 0 };
    if (classId) {
      const { data: attendanceData } = await supabaseAdmin
        .from("attendance")
        .select("status, date")
        .eq("student_id", student.id)
        .eq("class_id", classId);
      if (attendanceData) {
        const now = new Date();
        const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
        const total = attendanceData.length;
        const present = attendanceData.filter((r: any) => r.status === "Presente").length;
        const frequency = total > 0 ? Math.round((present / total) * 100) : 0;
        const monthAbsences = attendanceData.filter(
          (r: any) => r.date >= monthStart && r.status !== "Presente"
        ).length;
        attendanceStats = { frequency, monthAbsences, total };
      }
    }

    // ═══ COMMUNICATIONS ═══
    const { data: commsData } = await supabaseAdmin
      .from("communications")
      .select("title, created_at")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(5);
    const communications = (commsData || []).map((c: any) => ({
      data: new Date(c.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      titulo: c.title,
    }));

    // ═══ EVENTS ═══
    const today = new Date().toISOString().split("T")[0];
    const { data: eventsData } = await supabaseAdmin
      .from("calendar_events")
      .select("title, event_date")
      .gte("event_date", today)
      .order("event_date", { ascending: true })
      .limit(5);
    const events = (eventsData || []).map((e: any) => ({
      data: new Date(e.event_date + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      titulo: e.title,
    }));

    // ═══ INCLUSION ═══
    let inclusion = null;
    if (student.has_disability) {
      const { data: incProfile } = await supabaseAdmin
        .from("student_inclusion_profiles")
        .select("primary_diagnosis, diagnosis_cid, tea_support_level, disability_categories, needs_mediator, mediator_name, communication_level, mobility_level")
        .eq("student_id", student.id)
        .single();

      const { data: peiData } = await supabaseAdmin
        .from("pei_plans")
        .select("id, status, approved_at, family_observations, created_at")
        .eq("student_id", student.id)
        .eq("status", "ativo")
        .order("created_at", { ascending: false })
        .limit(1);

      const activePei = peiData?.[0] as any;

      let goals: any[] = [];
      if (activePei) {
        const { data: goalsData } = await supabaseAdmin
          .from("pei_goals")
          .select("id, area, goal_description, progress_pct, progress_status, timeframe")
          .eq("pei_id", activePei.id)
          .order("sort_order", { ascending: true });
        goals = (goalsData || []).map((g: any) => ({
          area: g.area,
          description: g.goal_description,
          progressPct: g.progress_pct || 0,
          status: g.progress_status || "não_iniciada",
          timeframe: g.timeframe,
        }));
      }

      const { data: aeeData } = await supabaseAdmin
        .from("aee_sessions")
        .select("session_date, objectives, observations, session_type, attendance_status")
        .eq("student_id", student.id)
        .order("session_date", { ascending: false })
        .limit(5);

      const aeeSessions = (aeeData || []).map((s: any) => ({
        date: new Date(s.session_date + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
        objectives: s.objectives,
        observations: s.observations,
        type: s.session_type,
        status: s.attendance_status,
      }));

      inclusion = {
        hasDisability: true,
        diagnosis: incProfile?.primary_diagnosis || student.disability_type || "PcD",
        diagnosisCid: incProfile?.diagnosis_cid || null,
        teaLevel: incProfile?.tea_support_level || null,
        disabilityCategories: incProfile?.disability_categories || [],
        needsMediator: incProfile?.needs_mediator || false,
        mediatorName: incProfile?.mediator_name || null,
        communicationLevel: incProfile?.communication_level || null,
        pei: activePei
          ? {
              id: activePei.id,
              status: activePei.status,
              approvedAt: activePei.approved_at,
              familyObservations: activePei.family_observations || "",
            }
          : null,
        goals,
        aeeSessions,
      };
    }

    return new Response(
      JSON.stringify({
        children: childrenEnriched,
        student: { full_name: student.full_name, className, schoolName },
        grades,
        attendance: attendanceStats,
        communications,
        events,
        inclusion,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Error:", err);
    return new Response(
      JSON.stringify({ error: "Erro interno do servidor" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
