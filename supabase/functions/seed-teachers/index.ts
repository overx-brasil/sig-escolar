import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const schoolIds = [
    "aa7bc55d-4955-4ba7-8662-5d73c50df642",
    "070b22e2-9eef-4065-88be-c789b3798736",
    "6c914f39-f1f9-4f05-90f8-c40f0308533c",
    "fd6f219b-c1a1-43e8-8b79-f4a3c95680ec",
    "afa25430-696c-4d63-a9cc-7ac1ce50a376",
    "a1b2c3d4-0001-4000-8000-000000000001",
    "a1b2c3d4-0002-4000-8000-000000000002",
    "a1b2c3d4-0003-4000-8000-000000000003",
    "a1b2c3d4-0004-4000-8000-000000000004",
    "a1b2c3d4-0005-4000-8000-000000000005",
    "a1b2c3d4-0006-4000-8000-000000000006",
    "a1b2c3d4-0007-4000-8000-000000000007",
  ];

  const teachers = [
    { full_name: "Maria das Graças Oliveira", cpf: "111.111.111-01", registration_number: "MAT-2026-001", role_type: "Regente", employment_type: "Efetivo", hire_date: "2012-03-01", weekly_hours: 40, education_degree: "Mestrado", education_field: "Pedagogia", specializations: "Alfabetização e Letramento", functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0001", email: "maria.gracas@escola.ce.gov.br" },
    { full_name: "Francisco Souza Lima", cpf: "111.111.111-02", registration_number: "MAT-2026-002", role_type: "Regente", employment_type: "Efetivo", hire_date: "2010-02-15", weekly_hours: 40, education_degree: "Especialização", education_field: "Matemática", specializations: "Educação Matemática", functional_status: "Ativo", shifts: ["Manhã"], phone: "(85) 99901-0002", email: "francisco.lima@escola.ce.gov.br" },
    { full_name: "Antônia Ferreira Costa", cpf: "111.111.111-03", registration_number: "MAT-2026-003", role_type: "Especialista", employment_type: "Efetivo", hire_date: "2015-07-20", weekly_hours: 20, education_degree: "Graduação", education_field: "Educação Física", specializations: "Psicomotricidade", functional_status: "Ativo", shifts: ["Manhã"], phone: "(85) 99901-0003", email: "antonia.costa@escola.ce.gov.br" },
    { full_name: "José Carlos Almeida", cpf: "111.111.111-04", registration_number: "MAT-2026-004", role_type: "Regente", employment_type: "Contratado", hire_date: "2023-02-01", weekly_hours: 40, education_degree: "Graduação", education_field: "Letras - Português", specializations: null, functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0004", email: "jose.almeida@escola.ce.gov.br" },
    { full_name: "Francisca Moreira Silva", cpf: "111.111.111-05", registration_number: "MAT-2026-005", role_type: "AEE", employment_type: "Efetivo", hire_date: "2014-03-10", weekly_hours: 40, education_degree: "Especialização", education_field: "Educação Especial", specializations: "Atendimento Educacional Especializado, Libras", functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0005", email: "francisca.silva@escola.ce.gov.br" },
    { full_name: "Raimundo Nonato Pereira", cpf: "111.111.111-06", registration_number: "MAT-2026-006", role_type: "Regente", employment_type: "Efetivo", hire_date: "2011-08-01", weekly_hours: 40, education_degree: "Mestrado", education_field: "Ciências", specializations: "Ensino de Ciências Naturais", functional_status: "Licença Médica", shifts: ["Tarde"], phone: "(85) 99901-0006", email: "raimundo.pereira@escola.ce.gov.br" },
    { full_name: "Ana Cláudia Nascimento", cpf: "111.111.111-07", registration_number: "MAT-2026-007", role_type: "Coordenador", employment_type: "Efetivo", hire_date: "2010-03-01", weekly_hours: 40, education_degree: "Especialização", education_field: "Gestão Escolar", specializations: "Coordenação Pedagógica", functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0007", email: "ana.nascimento@escola.ce.gov.br" },
    { full_name: "Pedro Henrique Santos", cpf: "111.111.111-08", registration_number: "MAT-2026-008", role_type: "Regente", employment_type: "Temporário", hire_date: "2025-02-01", weekly_hours: 20, education_degree: "Graduação", education_field: "História", specializations: null, functional_status: "Ativo", shifts: ["Tarde"], phone: "(85) 99901-0008", email: "pedro.santos@escola.ce.gov.br" },
    { full_name: "Joana Darck Rodrigues", cpf: "111.111.111-09", registration_number: "MAT-2026-009", role_type: "Regente", employment_type: "Efetivo", hire_date: "2013-02-15", weekly_hours: 40, education_degree: "Especialização", education_field: "Pedagogia", specializations: "Educação Infantil", functional_status: "Ativo", shifts: ["Manhã"], phone: "(85) 99901-0009", email: "joana.rodrigues@escola.ce.gov.br" },
    { full_name: "Luiz Fernando Araújo", cpf: "111.111.111-10", registration_number: "MAT-2026-010", role_type: "Especialista", employment_type: "Contratado", hire_date: "2022-03-01", weekly_hours: 20, education_degree: "Graduação", education_field: "Artes Visuais", specializations: "Arte-educação", functional_status: "Ativo", shifts: ["Manhã"], phone: "(85) 99901-0010", email: "luiz.araujo@escola.ce.gov.br" },
    { full_name: "Tereza Cristina Barros", cpf: "111.111.111-11", registration_number: "MAT-2026-011", role_type: "Regente", employment_type: "Efetivo", hire_date: "2016-02-01", weekly_hours: 40, education_degree: "Mestrado", education_field: "Geografia", specializations: "Ensino de Geografia", functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0011", email: "tereza.barros@escola.ce.gov.br" },
    { full_name: "Carlos Eduardo Monteiro", cpf: "111.111.111-12", registration_number: "MAT-2026-012", role_type: "Monitor", employment_type: "Contratado", hire_date: "2024-02-01", weekly_hours: 40, education_degree: "Graduação", education_field: "Pedagogia", specializations: null, functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0012", email: "carlos.monteiro@escola.ce.gov.br" },
    { full_name: "Socorro Maria Vasconcelos", cpf: "111.111.111-13", registration_number: "MAT-2026-013", role_type: "Regente", employment_type: "Efetivo", hire_date: "2010-07-01", weekly_hours: 40, education_degree: "Doutorado", education_field: "Linguística", specializations: "Linguística Aplicada ao Ensino", functional_status: "Férias", shifts: ["Manhã"], phone: "(85) 99901-0013", email: "socorro.vasconcelos@escola.ce.gov.br" },
    { full_name: "Antônio Marcos Bezerra", cpf: "111.111.111-14", registration_number: "MAT-2026-014", role_type: "Regente", employment_type: "Efetivo", hire_date: "2017-02-15", weekly_hours: 40, education_degree: "Especialização", education_field: "Matemática", specializations: "Matemática Financeira", functional_status: "Ativo", shifts: ["Tarde"], phone: "(85) 99901-0014", email: "antonio.bezerra@escola.ce.gov.br" },
    { full_name: "Lúcia Helena Cavalcante", cpf: "111.111.111-15", registration_number: "MAT-2026-015", role_type: "Auxiliar", employment_type: "Contratado", hire_date: "2023-08-01", weekly_hours: 20, education_degree: "Graduação", education_field: "Pedagogia", specializations: null, functional_status: "Ativo", shifts: ["Tarde"], phone: "(85) 99901-0015", email: "lucia.cavalcante@escola.ce.gov.br" },
    { full_name: "Manoel Ribeiro Filho", cpf: "111.111.111-16", registration_number: "MAT-2026-016", role_type: "Regente", employment_type: "Efetivo", hire_date: "2012-02-01", weekly_hours: 40, education_degree: "Especialização", education_field: "Ciências Biológicas", specializations: "Educação Ambiental", functional_status: "Readaptado", shifts: ["Manhã"], phone: "(85) 99901-0016", email: "manoel.ribeiro@escola.ce.gov.br" },
    { full_name: "Rita de Cássia Moura", cpf: "111.111.111-17", registration_number: "MAT-2026-017", role_type: "Regente", employment_type: "Efetivo", hire_date: "2018-02-01", weekly_hours: 40, education_degree: "Mestrado", education_field: "Pedagogia", specializations: "Currículo e Avaliação", functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0017", email: "rita.moura@escola.ce.gov.br" },
    { full_name: "Cícero Augusto Fernandes", cpf: "111.111.111-18", registration_number: "MAT-2026-018", role_type: "Especialista", employment_type: "Efetivo", hire_date: "2015-03-01", weekly_hours: 20, education_degree: "Graduação", education_field: "Música", specializations: "Musicalização Infantil", functional_status: "Ativo", shifts: ["Manhã"], phone: "(85) 99901-0018", email: "cicero.fernandes@escola.ce.gov.br" },
    { full_name: "Fátima Régia Lopes", cpf: "111.111.111-19", registration_number: "MAT-2026-019", role_type: "Regente", employment_type: "Contratado", hire_date: "2024-02-15", weekly_hours: 40, education_degree: "Graduação", education_field: "Letras - Inglês", specializations: null, functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0019", email: "fatima.lopes@escola.ce.gov.br" },
    { full_name: "Sebastião Ferreira Gomes", cpf: "111.111.111-20", registration_number: "MAT-2026-020", role_type: "Regente", employment_type: "Efetivo", hire_date: "2011-02-01", weekly_hours: 40, education_degree: "Especialização", education_field: "Filosofia", specializations: "Ética e Cidadania", functional_status: "Ativo", shifts: ["Tarde"], phone: "(85) 99901-0020", email: "sebastiao.gomes@escola.ce.gov.br" },
    { full_name: "Cleide Maria Pinheiro", cpf: "111.111.111-21", registration_number: "MAT-2026-021", role_type: "AEE", employment_type: "Efetivo", hire_date: "2016-07-01", weekly_hours: 40, education_degree: "Especialização", education_field: "Psicopedagogia", specializations: "Educação Inclusiva, Braille", functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0021", email: "cleide.pinheiro@escola.ce.gov.br" },
    { full_name: "Valdeci Soares de Melo", cpf: "111.111.111-22", registration_number: "MAT-2026-022", role_type: "Regente", employment_type: "Temporário", hire_date: "2025-02-15", weekly_hours: 20, education_degree: "Graduação", education_field: "Sociologia", specializations: null, functional_status: "Ativo", shifts: ["Tarde"], phone: "(85) 99901-0022", email: "valdeci.melo@escola.ce.gov.br" },
    { full_name: "Aparecida Sousa Rocha", cpf: "111.111.111-23", registration_number: "MAT-2026-023", role_type: "Regente", employment_type: "Efetivo", hire_date: "2014-02-01", weekly_hours: 40, education_degree: "Mestrado", education_field: "Educação", specializations: "Tecnologias Educacionais", functional_status: "Ativo", shifts: ["Manhã"], phone: "(85) 99901-0023", email: "aparecida.rocha@escola.ce.gov.br" },
    { full_name: "Domingos Sávio Teixeira", cpf: "111.111.111-24", registration_number: "MAT-2026-024", role_type: "Regente", employment_type: "Efetivo", hire_date: "2013-07-15", weekly_hours: 40, education_degree: "Especialização", education_field: "Química", specializations: "Ensino de Química", functional_status: "Ativo", shifts: ["Manhã", "Tarde"], phone: "(85) 99901-0024", email: "domingos.teixeira@escola.ce.gov.br" },
    { full_name: "Iracema Barbosa Nunes", cpf: "111.111.111-25", registration_number: "MAT-2026-025", role_type: "Regente", employment_type: "Contratado", hire_date: "2022-02-01", weekly_hours: 40, education_degree: "Graduação", education_field: "Pedagogia", specializations: "Educação do Campo", functional_status: "Ativo", shifts: ["Manhã"], phone: "(85) 99901-0025", email: "iracema.nunes@escola.ce.gov.br" },
  ];

  const results: any[] = [];

  // Insert teachers
  for (const t of teachers) {
    const { data, error } = await supabase
      .from("teachers")
      .insert(t)
      .select("id")
      .single();

    if (error) {
      results.push({ name: t.full_name, error: error.message });
      continue;
    }

    // Assign to 1-2 schools
    const primarySchool = schoolIds[Math.floor(Math.random() * schoolIds.length)];
    const links = [
      { teacher_id: data.id, school_id: primarySchool, allocated_hours: t.weekly_hours > 20 ? 20 : t.weekly_hours, is_primary: true },
    ];

    if (t.weekly_hours === 40) {
      let secondSchool = schoolIds[Math.floor(Math.random() * schoolIds.length)];
      while (secondSchool === primarySchool) {
        secondSchool = schoolIds[Math.floor(Math.random() * schoolIds.length)];
      }
      links.push({ teacher_id: data.id, school_id: secondSchool, allocated_hours: 20, is_primary: false });
    }

    // Delete existing links and re-insert
    await supabase.from("teacher_schools").delete().eq("teacher_id", data.id);
    const { error: linkError } = await supabase.from("teacher_schools").insert(links);

    results.push({ name: t.full_name, id: data.id, schools: links.length, error: linkError?.message });
  }

  return new Response(JSON.stringify({ total: results.length, results }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
