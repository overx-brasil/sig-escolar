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

    const today = new Date().toISOString().split("T")[0];

    // Get overdue loans with book and student info
    const { data: overdueLoans, error: loansError } = await supabase
      .from("library_loans")
      .select("id, due_date, school_id, book_id, student_id, library_books(title), students(full_name)")
      .eq("status", "Emprestado")
      .lt("due_date", today);

    if (loansError) throw loansError;
    if (!overdueLoans?.length) {
      return new Response(
        JSON.stringify({ message: "Nenhum empréstimo em atraso", count: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Group overdue loans by school_id
    const bySchool: Record<string, typeof overdueLoans> = {};
    for (const loan of overdueLoans) {
      const sid = loan.school_id;
      if (!sid) continue;
      if (!bySchool[sid]) bySchool[sid] = [];
      bySchool[sid].push(loan);
    }

    let notificationsCreated = 0;

    for (const [schoolId, loans] of Object.entries(bySchool)) {
      // Find director(s) of this school
      const { data: directors } = await supabase
        .from("profiles")
        .select("id")
        .eq("school_id", schoolId)
        .eq("role", "diretor")
        .eq("is_active", true);

      if (!directors?.length) continue;

      const bookList = loans
        .map((l: any) => {
          const title = l.library_books?.title || "Livro";
          const student = l.students?.full_name || "Aluno";
          const daysOverdue = Math.ceil(
            (new Date(today).getTime() - new Date(l.due_date).getTime()) / 86400000
          );
          return `• "${title}" — ${student} (${daysOverdue} dia${daysOverdue > 1 ? "s" : ""} de atraso)`;
        })
        .join("\n");

      for (const director of directors) {
        // Check if we already notified today to avoid duplicates
        const { data: existing } = await supabase
          .from("notifications")
          .select("id")
          .eq("user_id", director.id)
          .eq("module", "biblioteca")
          .gte("created_at", `${today}T00:00:00`)
          .like("title", "%atraso%")
          .limit(1);

        if (existing?.length) continue;

        await supabase.from("notifications").insert({
          user_id: director.id,
          title: `📚 ${loans.length} livro${loans.length > 1 ? "s" : ""} em atraso`,
          message: `Existem ${loans.length} empréstimo${loans.length > 1 ? "s" : ""} vencido${loans.length > 1 ? "s" : ""} na biblioteca:\n${bookList}`,
          type: "alerta",
          module: "biblioteca",
          metadata: { school_id: schoolId, overdue_count: loans.length },
        });
        notificationsCreated++;
      }
    }

    return new Response(
      JSON.stringify({
        message: `Verificação concluída`,
        overdue: overdueLoans.length,
        notifications_created: notificationsCreated,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
