import { corsHeaders, jsonResponse, errorResponse, handleCors, createServiceClient } from "../_shared/response.ts";

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const supabaseAdmin = createServiceClient();

  const log: string[] = [];
  const err: string[] = [];

  try {
    // 1. Get school IDs
    const { data: schools } = await supabaseAdmin.from("schools").select("id, name").eq("is_active", true).order("name");
    if (!schools?.length) throw new Error("No schools found");
    const school1 = schools[0].id; // first school
    log.push(`Found ${schools.length} schools. Primary: ${schools[0].name}`);

    // 2. Create missing user profiles (contador, bibliotecario, monitor)
    const missingUsers = [
      { email: "contador@edugestao.com", password: "Edu@2026", full_name: "José Augusto Melo", role: "contador", school_id: school1 },
      { email: "biblio@edugestao.com", password: "Edu@2026", full_name: "Lúcia Helena Cavalcante", role: "bibliotecario", school_id: school1 },
      { email: "monitor@edugestao.com", password: "Edu@2026", full_name: "Carlos Eduardo Monteiro", role: "monitor", school_id: school1 },
    ];

    for (const u of missingUsers) {
      const { data: existing } = await supabaseAdmin.from("profiles").select("id").eq("email", u.email).maybeSingle();
      if (existing) {
        log.push(`User ${u.email} already exists, updating school_id`);
        await supabaseAdmin.from("profiles").update({ school_id: u.school_id }).eq("id", existing.id);
        continue;
      }

      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true,
        user_metadata: { full_name: u.full_name, role: u.role, must_change_password: false },
      });

      if (error) {
        err.push(`User ${u.email}: ${error.message}`);
        continue;
      }

      if (data.user) {
        await supabaseAdmin.from("profiles").update({ school_id: u.school_id }).eq("id", data.user.id);
        log.push(`Created user ${u.email} (${u.role})`);
      }
    }

    // 3. Busca Ativa cases — find students with most absences
    const { data: students } = await supabaseAdmin.from("students").select("id, full_name, school_id").eq("is_active", true).limit(10);
    
    const { count: existingCases } = await supabaseAdmin.from("busca_ativa_cases").select("id", { count: "exact", head: true });
    
    if ((existingCases || 0) === 0 && students?.length) {
      const casesToInsert = students.slice(0, 3).map((s, i) => ({
        student_id: s.id,
        school_id: s.school_id,
        consecutive_absences: 5 + i * 2,
        status: i === 0 ? "Aberto" : i === 1 ? "Em andamento" : "Aberto",
        opened_at: new Date(2026, 2, 1 + i * 3).toISOString(),
      }));

      const { error: caseErr } = await supabaseAdmin.from("busca_ativa_cases").insert(casesToInsert);
      if (caseErr) err.push(`Busca ativa: ${caseErr.message}`);
      else log.push(`Created ${casesToInsert.length} busca ativa cases`);

      // Add actions
      const { data: insertedCases } = await supabaseAdmin.from("busca_ativa_cases").select("id").order("created_at", { ascending: false }).limit(3);
      if (insertedCases?.length) {
        const actions = [
          { case_id: insertedCases[0].id, action_type: "Ligação Telefônica", description: "Tentou contato com responsável, sem sucesso.", action_date: "2026-03-05" },
          { case_id: insertedCases[0].id, action_type: "Visita Domiciliar", description: "Visitou residência, família em situação de vulnerabilidade.", action_date: "2026-03-08" },
          { case_id: insertedCases[1]?.id || insertedCases[0].id, action_type: "Ligação Telefônica", description: "Responsável informou que aluno está doente.", action_date: "2026-03-10" },
        ];
        await supabaseAdmin.from("busca_ativa_actions").insert(actions);
        log.push("Created busca ativa actions");
      }
    } else {
      log.push("Busca ativa cases already exist, skipping");
    }

    // 4. Carbon Inventory — seed for all schools
    const { count: existingCarbon } = await supabaseAdmin.from("carbon_inventory").select("id", { count: "exact", head: true });
    
    if ((existingCarbon || 0) === 0) {
      const carbonRecords = schools.slice(0, 6).map((s, i) => ({
        school_id: s.id,
        month: 3,
        year: 2026,
        digital_documents_count: 50 + i * 20,
        paper_pages_saved: 200 + i * 80,
        paper_co2_saved: (200 + i * 80) * 0.005,
        transport_km_optimized: 100 + i * 30,
        transport_co2_saved: (100 + i * 30) * 0.12,
        remote_lessons_hours: 10 + i * 5,
        remote_co2_saved: (10 + i * 5) * 15 * 0.12,
        food_waste_avoided_kg: 5 + i * 2,
        food_waste_co2_saved: (5 + i * 2) * 2.5,
        total_co2_saved: 0, // calculated below
        trees_equivalent: 0,
        methodology: "SIGEscolar ESG v1.0 — GHG Protocol Brasil + IPCC AR6",
      }));

      // Calculate totals
      for (const r of carbonRecords) {
        r.total_co2_saved = r.paper_co2_saved + r.transport_co2_saved + r.remote_co2_saved + r.food_waste_co2_saved;
        r.trees_equivalent = r.total_co2_saved / 22;
      }

      const { error: carbonErr } = await supabaseAdmin.from("carbon_inventory").insert(carbonRecords);
      if (carbonErr) err.push(`Carbon: ${carbonErr.message}`);
      else log.push(`Created ${carbonRecords.length} carbon inventory records`);
    } else {
      log.push("Carbon inventory already exists, skipping");
    }

    // 5. ESG Scores
    const { count: existingESG } = await supabaseAdmin.from("esg_scores").select("id", { count: "exact", head: true });
    
    if ((existingESG || 0) === 0) {
      const levels = ["Crítico", "Inicial", "Intermediário", "Avançado", "Referência"];
      const esgRecords = schools.slice(0, 6).map((s, i) => {
        const eScore = 30 + i * 10 + Math.floor(Math.random() * 10);
        const sScore = 40 + i * 8 + Math.floor(Math.random() * 10);
        const gScore = 35 + i * 9 + Math.floor(Math.random() * 10);
        const total = eScore * 0.4 + sScore * 0.35 + gScore * 0.25;
        const levelIdx = total < 30 ? 0 : total < 50 ? 1 : total < 70 ? 2 : total < 85 ? 3 : 4;
        return {
          school_id: s.id,
          month: 3,
          year: 2026,
          e_score: Math.min(eScore, 100),
          s_score: Math.min(sScore, 100),
          g_score: Math.min(gScore, 100),
          esg_total: Math.min(Math.round(total * 10) / 10, 100),
          esg_level: levels[levelIdx],
        };
      });

      const { error: esgErr } = await supabaseAdmin.from("esg_scores").insert(esgRecords);
      if (esgErr) err.push(`ESG: ${esgErr.message}`);
      else log.push(`Created ${esgRecords.length} ESG scores`);
    } else {
      log.push("ESG scores already exist, skipping");
    }

    // 6. ESG Certifications (for top schools)
    const { count: existingCerts } = await supabaseAdmin.from("esg_certifications").select("id", { count: "exact", head: true });
    
    if ((existingCerts || 0) === 0 && schools.length >= 2) {
      const certs = [
        {
          school_id: schools[0].id,
          certification_year: 2026,
          level: "Prata",
          esg_score_avg: 62.5,
          co2_total_saved: 180.3,
          trees_equivalent: 8.2,
          certificate_number: "SIGESCOLAR-ESG-2026-00001",
          valid_until: "2027-03-22",
        },
        {
          school_id: schools[1].id,
          certification_year: 2026,
          level: "Bronze",
          esg_score_avg: 51.2,
          co2_total_saved: 120.5,
          trees_equivalent: 5.5,
          certificate_number: "SIGESCOLAR-ESG-2026-00002",
          valid_until: "2027-03-22",
        },
      ];

      const { error: certErr } = await supabaseAdmin.from("esg_certifications").insert(certs);
      if (certErr) err.push(`Certs: ${certErr.message}`);
      else log.push("Created 2 ESG certifications");
    }

    // 7. ODS Targets seed
    const { count: existingODS } = await supabaseAdmin.from("sustainability_goals").select("id", { count: "exact", head: true });
    
    if ((existingODS || 0) === 0) {
      const odsTargets = [
        { ods_number: 4, name: "Educação de Qualidade", description: "Taxa de aprovação acima de 90%", indicator: "Taxa de aprovação", current_value: 82, target_value: 90, unit: "%", academic_year: 2026, status: "Em andamento" },
        { ods_number: 4, name: "Educação de Qualidade", description: "Frequência média acima de 90%", indicator: "Frequência média", current_value: 87, target_value: 90, unit: "%", academic_year: 2026, status: "Em andamento" },
        { ods_number: 4, name: "Educação de Qualidade", description: "Evasão abaixo de 3%", indicator: "Taxa de evasão", current_value: 4.2, target_value: 3, unit: "%", academic_year: 2026, status: "Em andamento" },
        { ods_number: 10, name: "Redução das Desigualdades", description: "100% PcD com AEE", indicator: "Cobertura AEE", current_value: 78, target_value: 100, unit: "%", academic_year: 2026, status: "Em andamento" },
        { ods_number: 12, name: "Consumo Responsável", description: "Eliminar 90% do papel impresso", indicator: "Documentos digitais", current_value: 65, target_value: 90, unit: "%", academic_year: 2026, status: "Em andamento" },
        { ods_number: 13, name: "Ação Climática", description: "Reduzir pegada de carbono em 30%", indicator: "Redução CO₂", current_value: 18, target_value: 30, unit: "%", academic_year: 2026, status: "Em andamento" },
        { ods_number: 16, name: "Instituições Eficazes", description: "100% conformidade LGPD", indicator: "LGPD compliance", current_value: 92, target_value: 100, unit: "%", academic_year: 2026, status: "Em andamento" },
      ];

      const { error: odsErr } = await supabaseAdmin.from("sustainability_goals").insert(odsTargets);
      if (odsErr) err.push(`ODS: ${odsErr.message}`);
      else log.push("Created 7 ODS targets");
    }

    // 8. ESG AI Actions
    const { count: existingActions } = await supabaseAdmin.from("esg_ai_actions").select("id", { count: "exact", head: true });
    
    if ((existingActions || 0) === 0 && schools.length >= 2) {
      const aiActions = [
        { school_id: schools[0].id, action_type: "Ambiental", priority: "alta", title: "Digitalizar diários de classe", description: "Substituir diários impressos por registro digital. Economia estimada de 2.000 folhas/mês.", estimated_co2_impact: 10.0, estimated_cost_savings: 500, status: "sugerida", ai_reasoning: "Escola ainda usa 80% de diários em papel." },
        { school_id: schools[0].id, action_type: "Social", priority: "media", title: "Ampliar busca ativa digital", description: "Usar WhatsApp para contato com famílias de alunos faltosos antes da visita domiciliar.", estimated_co2_impact: 2.0, estimated_cost_savings: 200, status: "aceita", ai_reasoning: "3 casos de busca ativa abertos com visitas domiciliares custosas." },
        { school_id: schools[1].id, action_type: "Ambiental", priority: "alta", title: "Otimizar rotas de transporte", description: "Reorganizar pontos de embarque para reduzir 15km/dia nas rotas.", estimated_co2_impact: 36.0, estimated_cost_savings: 1200, status: "sugerida", ai_reasoning: "Rotas com sobreposição de trajetos identificada." },
        { school_id: schools[1].id, action_type: "Governança", priority: "baixa", title: "Completar cadastro Educacenso", description: "5 campos faltantes no cadastro de professores para exportação Educacenso.", estimated_co2_impact: 0, estimated_cost_savings: 0, status: "sugerida", ai_reasoning: "Validação Educacenso com 95% de completude." },
      ];

      const { error: actErr } = await supabaseAdmin.from("esg_ai_actions").insert(aiActions);
      if (actErr) err.push(`AI Actions: ${actErr.message}`);
      else log.push("Created 4 ESG AI actions");
    }

    // 9. Ensure school_ids are set on existing users
    const usersToFix = [
      { email: "diretor@edugestao.com", school_id: schools[0].id },
      { email: "secretario@edugestao.com", school_id: schools[0].id },
      { email: "professor@edugestao.com", school_id: schools[0].id },
      { email: "pai@edugestao.com", school_id: schools[0].id },
      { email: "coordenador@edugestao.com", school_id: schools[0].id },
      { email: "nutricionista@edugestao.com", school_id: schools[0].id },
      { email: "transporte@edugestao.com", school_id: schools[0].id },
    ];

    for (const u of usersToFix) {
      const { data: p } = await supabaseAdmin.from("profiles").select("id, school_id").eq("email", u.email).maybeSingle();
      if (p && !p.school_id) {
        await supabaseAdmin.from("profiles").update({ school_id: u.school_id }).eq("id", p.id);
        log.push(`Fixed school_id for ${u.email}`);
      }
    }

    return jsonResponse({ success: true, log, errors: err });

  } catch (error) {
    console.error("Seed error:", error);
    return jsonResponse({ 
      success: false, 
      error: error instanceof Error ? error.message : "Unknown error",
      log, 
      errors: err 
    }, 500);
  }
});
