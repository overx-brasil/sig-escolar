import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { threshold = 5 } = await req.json().catch(() => ({}));

    // Get all active enrollments with student/class info
    const { data: enrollments, error: enrollError } = await supabase
      .from("enrollments")
      .select("student_id, class_id, classes(school_id)")
      .eq("status", "Ativa");

    if (enrollError) throw enrollError;
    if (!enrollments?.length) {
      return new Response(
        JSON.stringify({ message: "Nenhuma matrícula ativa", cases_created: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get recent attendance records (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const fromDate = thirtyDaysAgo.toISOString().split("T")[0];

    const { data: attendance, error: attError } = await supabase
      .from("attendance")
      .select("student_id, class_id, date, status")
      .gte("date", fromDate)
      .order("date", { ascending: true });

    if (attError) throw attError;

    // Group attendance by student+class
    const studentAttendance: Record<string, { dates: { date: string; status: string }[]; schoolId: string }> = {};

    for (const enroll of enrollments) {
      const key = `${enroll.student_id}`;
      const schoolId = (enroll.classes as any)?.school_id;
      if (!schoolId) continue;
      if (!studentAttendance[key]) {
        studentAttendance[key] = { dates: [], schoolId };
      }
    }

    for (const att of (attendance || [])) {
      const key = `${att.student_id}`;
      if (studentAttendance[key]) {
        studentAttendance[key].dates.push({ date: att.date, status: att.status || "Presente" });
      }
    }

    // Find students with consecutive absences >= threshold
    let casesCreated = 0;
    let notificationsCreated = 0;

    for (const [studentId, data] of Object.entries(studentAttendance)) {
      // Sort by date and count max consecutive absences
      const sorted = data.dates.sort((a, b) => a.date.localeCompare(b.date));
      let maxConsecutive = 0;
      let currentConsecutive = 0;

      for (const record of sorted) {
        if (record.status === "Faltou" || record.status === "Ausente") {
          currentConsecutive++;
          maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
        } else {
          currentConsecutive = 0;
        }
      }

      if (maxConsecutive < threshold) continue;

      // Check if there's already an open case for this student
      const { data: existingCase } = await supabase
        .from("busca_ativa_cases")
        .select("id")
        .eq("student_id", studentId)
        .eq("status", "Aberto")
        .limit(1);

      if (existingCase?.length) continue;

      // Create Busca Ativa case
      const { error: caseError } = await supabase
        .from("busca_ativa_cases")
        .insert({
          student_id: studentId,
          school_id: data.schoolId,
          consecutive_absences: maxConsecutive,
          status: "Aberto",
        });

      if (caseError) continue;
      casesCreated++;

      // Notify school directors
      const { data: directors } = await supabase
        .from("profiles")
        .select("id")
        .eq("school_id", data.schoolId)
        .in("role", ["diretor", "secretario_escolar"])
        .eq("is_active", true);

      // Get student name
      const { data: student } = await supabase
        .from("students")
        .select("full_name")
        .eq("id", studentId)
        .single();

      const studentName = student?.full_name || "Aluno";

      for (const director of (directors || [])) {
        await supabase.from("notifications").insert({
          user_id: director.id,
          title: `🚨 Alerta de Evasão: ${studentName}`,
          message: `O aluno "${studentName}" acumulou ${maxConsecutive} faltas consecutivas. Um caso de Busca Ativa foi aberto automaticamente.`,
          type: "warning",
          module: "busca_ativa",
          metadata: { student_id: studentId, consecutive_absences: maxConsecutive },
        });
        notificationsCreated++;
      }
    }

    return new Response(
      JSON.stringify({
        message: "Verificação de evasão concluída",
        cases_created: casesCreated,
        notifications_created: notificationsCreated,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
