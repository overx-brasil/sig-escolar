import { handleCors, jsonResponse, errorResponse, validateAuth, createServiceClient } from "../_shared/response.ts";

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  const auth = await validateAuth(req);
  if (auth.error) return auth.error;

  const { data: callerProfile } = await auth.supabase
    .from("profiles")
    .select("role")
    .eq("id", auth.userId)
    .single();

  if (!callerProfile || !["desenvolvedor", "secretaria_educacao"].includes(callerProfile.role)) {
    return errorResponse("Acesso restrito a administradores", 403);
  }

  let body: {
    municipality_name: string;
    state: string;
    academic_year: number;
    admin_email: string;
    admin_password: string;
    admin_name: string;
    zip_code?: string;
    address?: string;
    school_name?: string;
    secretary_name?: string;
    cnpj?: string;
    phone?: string;
    mayor_name?: string;
  };

  try {
    body = await req.json();
  } catch {
    return errorResponse("JSON inválido", 400);
  }

  const { municipality_name, state, academic_year, admin_email, admin_password, admin_name, zip_code, address, school_name, secretary_name, cnpj, phone, mayor_name } = body;

  if (!municipality_name || !state || !academic_year || !admin_email || !admin_password || !admin_name) {
    return errorResponse("Campos obrigatórios: municipality_name, state, academic_year, admin_email, admin_password, admin_name", 400);
  }

  if (admin_password.length < 8) {
    return errorResponse("Senha deve ter pelo menos 8 caracteres", 400);
  }

  const serviceClient = createServiceClient();
  const log: string[] = [];
  let schoolId: string | null = null;

  // ─── Step 1: Create admin user ───
  let adminUserId: string | null = null;
  try {
    const { data: existingUsers } = await serviceClient.auth.admin.listUsers();
    const existing = existingUsers?.users?.find((u) => u.email === admin_email);

    if (existing) {
      adminUserId = existing.id;
      log.push(`⏭️ Usuário admin ${admin_email} já existe — pulado`);
    } else {
      const { data: newUser, error: createError } = await serviceClient.auth.admin.createUser({
        email: admin_email,
        password: admin_password,
        email_confirm: true,
        user_metadata: { full_name: admin_name, role: "secretaria_educacao" },
      });

      if (createError) {
        log.push(`❌ Erro ao criar admin: ${createError.message}`);
        return jsonResponse({ success: false, log }, 500);
      }

      adminUserId = newUser.user.id;

      const { error: profileError } = await serviceClient
        .from("profiles")
        .upsert({
          id: newUser.user.id,
          full_name: admin_name,
          email: admin_email,
          role: "secretaria_educacao",
        }, { onConflict: "id" });

      if (profileError) {
        log.push(`⚠️ Usuário criado mas erro no perfil: ${profileError.message}`);
      } else {
        log.push(`✅ Usuário admin criado: ${admin_email} (secretaria_educacao)`);
      }
    }
  } catch (e) {
    log.push(`❌ Erro inesperado ao criar admin: ${e.message}`);
    return jsonResponse({ success: false, log }, 500);
  }

  // ─── Step 1.5: Upsert institutional config ───
  try {
    const configData: Record<string, unknown> = {
      municipality_name,
      state,
      city: municipality_name,
      address: address || null,
      zip_code: zip_code || null,
      secretary_name: secretary_name || null,
    };

    if (cnpj) configData.cnpj = cnpj;
    if (phone) configData.phone = phone;
    if (mayor_name) configData.mayor_name = mayor_name;

    const { error } = await serviceClient
      .from("municipal_institution_config")
      .upsert(configData, { onConflict: "municipality_name" });

    if (error) {
      log.push(`⚠️ Erro na config institucional: ${error.message}`);
    } else {
      log.push(`✅ Configuração institucional salva para ${municipality_name}/${state}`);
    }
  } catch (e) {
    log.push(`⚠️ Erro inesperado na config institucional: ${e.message}`);
  }

  // ─── Step 1.6: Create initial school ───
  if (school_name) {
    try {
      const { data: existingSchool } = await serviceClient
        .from("schools")
        .select("id")
        .eq("name", school_name)
        .maybeSingle();

      if (existingSchool) {
        schoolId = existingSchool.id;
        log.push(`⏭️ Escola "${school_name}" já existe — pulada`);
      } else {
        const { data: newSchool, error } = await serviceClient
          .from("schools")
          .insert({
            name: school_name,
            city: municipality_name,
            state,
            address: address || null,
            cep: zip_code || null,
            is_active: true,
          })
          .select("id")
          .single();

        if (error) {
          log.push(`⚠️ Erro ao criar escola: ${error.message}`);
        } else {
          schoolId = newSchool.id;
          log.push(`✅ Escola criada: ${school_name}`);
        }
      }

      // Link admin to school
      if (schoolId && adminUserId) {
        await serviceClient
          .from("profiles")
          .update({ school_id: schoolId })
          .eq("id", adminUserId);
        log.push(`✅ Admin vinculado à escola`);
      }
    } catch (e) {
      log.push(`⚠️ Erro inesperado ao criar escola: ${e.message}`);
    }
  }

  // ─── Step 2: Insert BNCC subjects ───
  const subjects = [
    { name: "Língua Portuguesa", code: "LP_EF", education_level: "Ensino Fundamental" },
    { name: "Matemática", code: "MAT_EF", education_level: "Ensino Fundamental" },
    { name: "Ciências", code: "CIE_EF", education_level: "Ensino Fundamental" },
    { name: "História", code: "HIS_EF", education_level: "Ensino Fundamental" },
    { name: "Geografia", code: "GEO_EF", education_level: "Ensino Fundamental" },
    { name: "Educação Física", code: "EDF_EF", education_level: "Ensino Fundamental" },
    { name: "Arte", code: "ART_EF", education_level: "Ensino Fundamental" },
    { name: "Língua Inglesa", code: "ING_EF", education_level: "Ensino Fundamental" },
    { name: "Ensino Religioso", code: "ER_EF", education_level: "Ensino Fundamental" },
    { name: "Campos de Experiência", code: "CE_EI", education_level: "Educação Infantil" },
    { name: "Língua Portuguesa", code: "LP_EM", education_level: "Ensino Médio" },
    { name: "Matemática", code: "MAT_EM", education_level: "Ensino Médio" },
    { name: "Biologia", code: "BIO_EM", education_level: "Ensino Médio" },
    { name: "Física", code: "FIS_EM", education_level: "Ensino Médio" },
    { name: "Química", code: "QUI_EM", education_level: "Ensino Médio" },
    { name: "História", code: "HIS_EM", education_level: "Ensino Médio" },
    { name: "Geografia", code: "GEO_EM", education_level: "Ensino Médio" },
    { name: "Sociologia", code: "SOC_EM", education_level: "Ensino Médio" },
    { name: "Filosofia", code: "FIL_EM", education_level: "Ensino Médio" },
    { name: "Língua Inglesa", code: "ING_EM", education_level: "Ensino Médio" },
    { name: "Educação Física", code: "EDF_EM", education_level: "Ensino Médio" },
    { name: "Arte", code: "ART_EM", education_level: "Ensino Médio" },
  ];

  try {
    let inserted = 0;
    for (const subj of subjects) {
      const { data: existing } = await serviceClient
        .from("subjects")
        .select("id")
        .eq("code", subj.code)
        .maybeSingle();

      if (!existing) {
        const { error } = await serviceClient.from("subjects").insert(subj);
        if (!error) inserted++;
      }
    }
    log.push(`✅ Disciplinas BNCC: ${inserted} inseridas, ${subjects.length - inserted} já existiam`);
  } catch (e) {
    log.push(`⚠️ Erro inesperado em disciplinas: ${e.message}`);
  }

  // ─── Step 3: Insert academic calendar ───
  try {
    const { count: existingCount } = await serviceClient
      .from("calendar_events")
      .select("id", { count: "exact", head: true })
      .eq("academic_year", academic_year);

    if (existingCount && existingCount > 0) {
      log.push(`⏭️ Calendário ${academic_year} já possui ${existingCount} eventos — pulado`);
    } else {
      const year = academic_year;
      const calendarEvents = [
        { title: "Início do Ano Letivo", event_date: `${year}-02-03`, event_type: "academico", is_holiday: false, academic_year: year, description: `Início das aulas ${year} — ${municipality_name}/${state}` },
        { title: "Carnaval", event_date: `${year}-02-17`, end_date: `${year}-02-18`, event_type: "feriado", is_holiday: true, academic_year: year },
        { title: "Sexta-feira Santa", event_date: `${year}-04-03`, event_type: "feriado", is_holiday: true, academic_year: year },
        { title: "Tiradentes", event_date: `${year}-04-21`, event_type: "feriado", is_holiday: true, academic_year: year },
        { title: "Dia do Trabalho", event_date: `${year}-05-01`, event_type: "feriado", is_holiday: true, academic_year: year },
        { title: "Corpus Christi", event_date: `${year}-06-04`, event_type: "feriado", is_holiday: true, academic_year: year },
        { title: "Encerramento do 1º Semestre", event_date: `${year}-06-30`, event_type: "academico", is_holiday: false, academic_year: year },
        { title: "Recesso Escolar", event_date: `${year}-07-01`, end_date: `${year}-07-15`, event_type: "recesso", is_holiday: false, academic_year: year, description: "Recesso de julho" },
        { title: "Início do 2º Semestre", event_date: `${year}-07-16`, event_type: "academico", is_holiday: false, academic_year: year },
        { title: "Independência do Brasil", event_date: `${year}-09-07`, event_type: "feriado", is_holiday: true, academic_year: year },
        { title: "Nossa Sra. Aparecida", event_date: `${year}-10-12`, event_type: "feriado", is_holiday: true, academic_year: year },
        { title: "Dia do Professor", event_date: `${year}-10-15`, event_type: "comemorativo", is_holiday: false, academic_year: year },
        { title: "Finados", event_date: `${year}-11-02`, event_type: "feriado", is_holiday: true, academic_year: year },
        { title: "Proclamação da República", event_date: `${year}-11-15`, event_type: "feriado", is_holiday: true, academic_year: year },
        { title: "Conselho de Classe Final", event_date: `${year}-12-10`, event_type: "academico", is_holiday: false, academic_year: year, description: "Reunião final de conselho de classe" },
        { title: "Encerramento do Ano Letivo", event_date: `${year}-12-18`, event_type: "academico", is_holiday: false, academic_year: year, description: `Término das aulas ${year}` },
        { title: "Recesso de Fim de Ano", event_date: `${year}-12-19`, end_date: `${year}-12-31`, event_type: "recesso", is_holiday: false, academic_year: year },
      ];

      const { error } = await serviceClient.from("calendar_events").insert(calendarEvents);
      if (error) {
        log.push(`⚠️ Erro ao inserir calendário: ${error.message}`);
      } else {
        log.push(`✅ Calendário ${year} criado com ${calendarEvents.length} eventos`);
      }
    }
  } catch (e) {
    log.push(`⚠️ Erro inesperado em calendário: ${e.message}`);
  }

  // ─── Step 4: Auto-mark checklist items ───
  try {
    const now = new Date().toISOString();
    const checklistItems = [
      { item_key: "seed_prod", completed: true, completed_by: auth.userId, completed_at: now, notes: `Seed executado para ${municipality_name}/${state} — ${academic_year}` },
      { item_key: "admin_user", completed: true, completed_by: auth.userId, completed_at: now, notes: `Admin: ${admin_email}` },
    ];

    for (const item of checklistItems) {
      await serviceClient
        .from("production_checklist")
        .upsert(item, { onConflict: "item_key" });
    }
    log.push("✅ Checklist de produção atualizada (seed_prod + admin_user)");
  } catch (e) {
    log.push(`⚠️ Erro ao atualizar checklist: ${e.message}`);
  }

  return jsonResponse({ success: true, log });
});
