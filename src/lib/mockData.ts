/**
 * Dados mocados "honestos" para demonstração e desenvolvimento local.
 * Contém informações completas para Escolas, Alunos e Professores.
 */

export const MOCK_SCHOOLS = [
  {
    id: "school-1",
    name: "EEMTI Júlia Catunda",
    code_inep: "23078456",
    address: "Rua João Rodrigues, 120",
    neighborhood: "Centro",
    city: "Santa Quitéria",
    state: "CE",
    cep: "62500-000",
    phone: "(88) 3628-1234",
    email: "julia.catunda@edu.ce.gov.br",
    principal_name: "Maria do Socorro Rocha",
    max_students: 450,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "school-2",
    name: "EEF Arraial do Povo",
    code_inep: "23089123",
    address: "Av. Melquíades Martírios, s/n",
    neighborhood: "Boa Vida",
    city: "Santa Quitéria",
    state: "CE",
    cep: "62500-000",
    phone: "(88) 3628-5678",
    email: "arraial.povo@santaquiteria.ce.gov.br",
    principal_name: "Francisco das Chagas Silva",
    max_students: 300,
    is_active: true,
    created_at: new Date().toISOString(),
  },
  {
    id: "school-3",
    name: "Centro de Educação Infantil Pequeno Príncipe",
    code_inep: "23091234",
    address: "Rua Tabelião Francisco Paiva, 45",
    neighborhood: "Piracicaba",
    city: "Santa Quitéria",
    state: "CE",
    cep: "62500-000",
    phone: "(88) 3628-9000",
    email: "pequeno.principe@santaquiteria.ce.gov.br",
    principal_name: "Antônia Lúcia de Oliveira",
    max_students: 150,
    is_active: true,
    created_at: new Date().toISOString(),
  }
];

export const MOCK_STUDENTS = [
  {
    id: "student-1",
    full_name: "Ana Beatriz Silva Santos",
    birth_date: "2012-05-14",
    cpf: "123.456.789-01",
    school_id: "school-1",
    situation: "Ativo",
    gender: "Masculino",
    guardian_name: "Maria Silva Santos",
    guardian_phone: "(88) 99988-7766",
    address_street: "Rua Pe. Eurico, 450",
    address_neighborhood: "Centro",
    is_active: true,
    schools: { name: "EEMTI Júlia Catunda" }
  },
  {
    id: "student-2",
    full_name: "Carlos Eduardo Oliveira Lima",
    birth_date: "2013-08-22",
    cpf: "234.567.890-12",
    school_id: "school-1",
    situation: "Ativo",
    gender: "Masculino",
    guardian_name: "Roberto Lima",
    guardian_phone: "(88) 98877-6655",
    address_street: "Rua Joaquim Bezerra, 12",
    address_neighborhood: "Serrinha",
    is_active: true,
    schools: { name: "EEMTI Júlia Catunda" }
  },
  {
    id: "student-3",
    full_name: "Daniela Ferreira Gomes",
    birth_date: "2014-01-10",
    cpf: "345.678.901-23",
    school_id: "school-2",
    situation: "Ativo",
    gender: "Feminino",
    guardian_name: "Lucia Gomes",
    guardian_phone: "(88) 97766-5544",
    address_street: "Vila Nova, casa 04",
    address_neighborhood: "Zona Rural",
    is_active: true,
    schools: { name: "EEF Arraial do Povo" }
  }
];

export const MOCK_TEACHERS = [
  {
    id: "teacher-1",
    full_name: "Professor Marcos Antônio Souza",
    cpf: "456.789.012-34",
    registration_number: "MAT-2024-001",
    role_type: "Regente",
    employment_type: "Efetivo",
    hire_date: "2015-02-01",
    weekly_hours: 40,
    education_degree: "Pós-graduação",
    education_field: "Matemática",
    functional_status: "Matriculado",
    phone: "(88) 96655-4433",
    email: "marcos.souza@edu.ce.gov.br",
    is_active: true
  },
  {
    id: "teacher-2",
    full_name: "Adriana Maria de Castro",
    cpf: "567.890.123-45",
    registration_number: "MAT-2024-002",
    role_type: "Especialista",
    employment_type: "Contratado",
    hire_date: "2022-03-15",
    weekly_hours: 20,
    education_degree: "Graduação",
    education_field: "Pedagogia",
    functional_status: "Matriculado",
    phone: "(88) 95544-3322",
    email: "adriana.castro@edu.ce.gov.br",
    is_active: true
  }
];

export const MOCK_TEACHER_SCHOOLS = [
  { teacher_id: "teacher-1", school_id: "school-1", allocated_hours: 40, schools: { name: "EEMTI Júlia Catunda" } },
  { teacher_id: "teacher-2", school_id: "school-2", allocated_hours: 20, schools: { name: "EEF Arraial do Povo" } }
];

export const MOCK_SUBJECTS = [
  { id: "sub-1", name: "Língua Portuguesa", code: "LP", education_level: "Fundamental", is_active: true, bncc_skills: ["EF15LP01", "EF15LP02"] },
  { id: "sub-2", name: "Matemática", code: "MAT", education_level: "Fundamental", is_active: true, bncc_skills: ["EF15MA01", "EF15MA02"] },
  { id: "sub-3", name: "Ciências", code: "CIE", education_level: "Fundamental", is_active: true, bncc_skills: ["EF15CI01"] },
];

export const MOCK_CLASSES = [
  { id: "class-1", name: "1º Ano A - Manhã", school_id: "school-1", grade: "1º Ano", shift: "Manhã", academic_year: 2024, education_level: "Fundamental", room: "Sala 01", max_students: 30, is_active: true, regente_teacher_id: "teacher-1", schools: { name: "EEMTI Júlia Catunda" } },
  { id: "class-2", name: "2º Ano B - Tarde", school_id: "school-1", grade: "2º Ano", shift: "Tarde", academic_year: 2024, education_level: "Fundamental", room: "Sala 04", max_students: 25, is_active: true, regente_teacher_id: "teacher-2", schools: { name: "EEMTI Júlia Catunda" } },
];

export const MOCK_ENROLLMENTS = [
  { id: "enr-1", student_id: "student-1", class_id: "class-1", enrollment_date: "2024-01-15", status: "Matriculado", academic_year: 2024, school_id: "school-1" },
];

export const MOCK_GRADES = [
  { id: "grd-1", student_id: "student-1", class_id: "class-1", subject_id: "sub-1", grade_value: 8.5, recovery_grade: null, final_grade: 8.5, evaluation_period: "1º Bimestre", academic_year: 2024, teacher_id: "teacher-1" },
];

export const MOCK_ATTENDANCE = [
  { id: "att-1", student_id: "student-1", class_id: "class-1", date: "2024-03-01", status: "Presente", subject_id: "sub-1" },
];

export const MOCK_TRANSPORT_VEHICLES = [
  { id: "veh-1", plate: "HTX-1234", model: "Mercedes-Benz LO 916", driver_name: "José Ferreira", driver_phone: "(88) 99223-4455", capacity: 32, is_active: true, year: 2022, fuel_type: "Diesel", school_id: "school-1" },
];

export const MOCK_TRANSPORT_ROUTES = [
  { id: "route-1", name: "Rota 01 - Centro / Piracicaba", description: "Atende alunos da zona urbana central", vehicle_id: "veh-1", school_id: "school-1", km_total: 12.5, is_active: true, shift: "Manhã" },
];

export const MOCK_MEAL_MENU = [
  { id: "menu-1", meal_type: "Almoço", description: "Arroz, feijão, frango desfiado e salada", calories: 450, school_id: "school-1", created_at: new Date().toISOString() },
];

export const MOCK_BUDGET_PROGRAMS = [
  { id: "prog-1", name: "Manutenção Predial", category: "Infraestrutura", total_budget: 250000.00, executed_amount: 185000.00, academic_year: 2024, school_id: "school-1" },
];

export const MOCK_EXPENSES = [
  { id: "exp-1", program_id: "prog-1", amount: 12500.00, date: "2024-03-05", description: "Reforma telhado bloco A", status: "Pago", school_id: "school-1", budget_programs: { name: "Manutenção Predial" } },
];

export const MOCK_ESG_INDICATORS = [
  { id: "esg-1", school_id: "school-1", indicator_type: "Ambiental", name: "Consumo de Papel", value: 450, unit: "Kg", period: "03/2024" },
];

export const MOCK_AUDIT_LOGS = [
  { id: "log-1", user_id: "user-1", user_name: "Admin Sistema", action: "UPDATE", module: "Acadêmico", description: "Alteração de nota", table_name: "grades", record_id: "grd-1", created_at: new Date().toISOString(), school_id: "school-1" },
];

export const MOCK_BNCC_SKILLS = [
  { id: "bncc-1", code: "EF01LP01", skill_description: "Reconhecer que textos são lidos e escritos da esquerda para a direita e de cima para baixo nas páginas.", education_level: "Ensino Fundamental - Anos Iniciais", grade_range: "1º ano", component: "Língua Portuguesa", area: "Linguagens", is_active: true },
  { id: "bncc-2", code: "EF01MA01", skill_description: "Utilizar números naturais como indicador de quantidade ou de ordem em diferentes situações cotidianas.", education_level: "Ensino Fundamental - Anos Iniciais", grade_range: "1º ano", component: "Matemática", area: "Matemática", is_active: true },
];

// Gerador de 147 habilidades CIEB para mock data completo
const CIEB_AXIS_CODES = [
  { code: "CD", name: "Cultura Digital", concepts: ["LD", "CI", "TS"] },
  { code: "TD", name: "Tecnologia Digital", concepts: ["RD", "HS", "CR"] },
  { code: "PC", name: "Pensamento Computacional", concepts: ["AB", "AL", "DE", "RP"] },
];

const STAGES = [
  { name: "Educação Infantil", grades: ["Ed. Infantil"] },
  { name: "Ensino Fundamental I", grades: ["1º Ano", "2º Ano", "3º Ano", "4º Ano", "5º Ano"] },
  { name: "Ensino Fundamental II", grades: ["6º Ano", "7º Ano", "8º Ano", "9º Ano"] },
];

const TECH_LEVELS = ["Emergente", "Básico", "Intermediário", "Avançado"];

function generateCiebSkills() {
  const skills = [];
  let id = 1;

  for (const axis of CIEB_AXIS_CODES) {
    for (const concept of axis.concepts) {
      for (const stage of STAGES) {
        for (const grade of stage.grades) {
          // Gerar ~5 habilidades por combinação de eixo+conceito+etapa
          const count = grade === "Ed. Infantil" ? 2 : 5;
          for (let i = 1; i <= count; i++) {
            skills.push({
              id: id++,
              code: `${axis.code}${grade.charAt(0)}${concept}${String(i).padStart(2, "0")}`,
              axis_code: axis.code,
              concept_code: concept,
              education_stage: stage.name,
              grade,
              skill_description: `Habilidade ${concept} - ${axis.name} para ${grade}: Compreender e aplicar conceitos de ${concept.toLowerCase()} em contextos educacionais.`,
              practices: [],
              bncc_general_competencies: [1, 2, 5],
              bncc_skill_codes: [],
              assessment_suggestions: [],
              reference_materials: [],
              school_tech_level: TECH_LEVELS[Math.floor(Math.random() * TECH_LEVELS.length)],
              teacher_tech_level: TECH_LEVELS[Math.floor(Math.random() * TECH_LEVELS.length)],
              is_active: true,
            });
          }
        }
      }
    }
  }

  return skills;
}

export const MOCK_CIEB_SKILLS = generateCiebSkills();

export const MOCK_LESSON_PLANS = [
  {
    id: "plan-1",
    title: "Alfabetização Quântica",
    objectives: "Desenvolver a percepção de leitura em crianças do 1º ano.",
    content: "Leitura dirigida e reconhecimento de fonemas.",
    methodology: "Roda de conversa e atividades lúdicas no tablet.",
    resources: "Livros, Quadro, Plataforma SigEscolar.",
    evaluation: "Observação direta e registro de progresso.",
    plan_date: "2026-04-10",
    class_id: "class-1",
    subject_id: "sub-1",
    status: "Aprovado",
    school_id: "school-1",
    academic_year: 2026,
    classes: { name: "1º Ano A", grade: "1º ano" },
    subjects: { name: "Língua Portuguesa" },
    teachers: { full_name: "Maria do Socorro Rocha" }
  }
];

export const MOCK_LIBRARY_BOOKS = [
  { id: "book-1", title: "Dom Casmurro", author: "Machado de Assis", isbn: "9788508129751", category: "Literatura", total_copies: 5, available_copies: 3, school_id: "school-1", is_active: true },
  { id: "book-2", title: "O Pequeno Príncipe", author: "Antoine de Saint-Exupéry", isbn: "9788520935514", category: "Infantil", total_copies: 10, available_copies: 8, school_id: "school-1", is_active: true },
  { id: "book-3", title: "A Hora da Estrela", author: "Clarice Lispector", isbn: "9788532508102", category: "Literatura", total_copies: 3, available_copies: 1, school_id: "school-1", is_active: true }
];

export const MOCK_LIBRARY_LOANS = [
  { id: "loan-1", book_id: "book-1", student_id: "student-1", school_id: "school-1", loan_date: "2026-03-20", due_date: "2026-04-03", return_date: null, status: "Emprestado" },
  { id: "loan-2", book_id: "book-2", student_id: "student-2", school_id: "school-1", loan_date: "2026-03-25", due_date: "2026-04-08", return_date: null, status: "Emprestado" }
];

export const MOCK_LIBRARY_RESERVATIONS = [
  { id: "res-1", book_id: "book-3", student_id: "student-3", school_id: "school-1", status: "pendente", created_at: new Date().toISOString() }
];

export const MOCK_ESG_METRICS = [
  { id: "esg-m-1", school_id: "school-1", metric_date: "2026-03-01", esg_score_total: 85, esg_score_e: 82, esg_score_s: 88, esg_score_g: 85, inclusion_students: 12, lgpd_compliance_rate: 94 }
];

export const MOCK_CARBON_INVENTORY = [
  { id: "carb-1", school_id: "school-1", year: 2026, month: 3, total_co2_saved: 150, trees_equivalent: 2.5 }
];

export const MOCK_ESG_SCORES = [
  { id: "score-1", school_id: "school-1", year: 2026, dimension: "Ambiental", score: 82 },
  { id: "score-2", school_id: "school-1", year: 2026, dimension: "Social", score: 88 },
  { id: "score-3", school_id: "school-1", year: 2026, dimension: "Governança", score: 85 }
];

export const MOCK_ODS_TARGETS = [
  { id: "ods-1", academic_year: 2026, target_number: 4, title: "Educação de Qualidade", status: "Atingida" },
  { id: "ods-2", academic_year: 2026, target_number: 5, title: "Igualdade de Gênero", status: "Em andamento" }
];

export const MOCK_SUSTAINABILITY_GOALS = [
  { id: "goal-1", school_id: "school-1", academic_year: 2026, title: "Redução de Papel", target_value: 20, current_value: 15, unit: "%", status: "atingida" }
];

export const MOCK_CALENDAR_EVENTS = [
  { id: "ev-1", title: "Conselho de Classe", event_date: "2026-04-15", event_type: "Conselho de Classe", is_holiday: false, school_id: null },
  { id: "ev-2", title: "Tiradentes", event_date: "2026-04-21", event_type: "Feriado", is_holiday: true, school_id: null },
  { id: "ev-3", title: "Planejamento Pedagógico", event_date: "2026-04-05", event_type: "Reunião", is_holiday: false, school_id: "school-1" }
];

export const MOCK_MEAL_INVENTORY = [
  { id: "inv-1", item_name: "Arroz Branco", quantity: 50, unit: "kg", min_quantity: 10, category: "Grãos", expiration_date: "2026-12-31", school_id: "school-1" },
  { id: "inv-2", item_name: "Feijão Carioca", quantity: 30, unit: "kg", min_quantity: 10, category: "Grãos", expiration_date: "2026-12-31", school_id: "school-1" },
  { id: "inv-3", item_name: "Frango Congelado", quantity: 100, unit: "kg", min_quantity: 20, category: "Proteínas", expiration_date: "2026-06-30", school_id: "school-1" }
];

export const MOCK_MEAL_SERVINGS = [
  { id: "serv-1", date: new Date().toISOString().split('T')[0], meal_type: "Almoço", students_served: 120, school_id: "school-1" },
  { id: "serv-2", date: new Date().toISOString().split('T')[0], meal_type: "Lanche", students_served: 115, school_id: "school-1" }
];

export const MOCK_MEAL_MOVEMENTS = [
  { id: "mov-1", item_id: "inv-1", type: "Entrada", quantity: 20, created_at: new Date().toISOString(), school_id: "school-1" },
  { id: "mov-2", item_id: "inv-2", type: "Saída", quantity: 5, created_at: new Date().toISOString(), school_id: "school-1" }
];

export const MOCK_UNIFORM_INVENTORY = [
  { id: "uni-1", item_name: "Camisa P", quantity: 100, school_id: "school-1" }
];

export const MOCK_UNIFORM_ITEMS = [
  {
    id: "item-1",
    name: "Camisa Polo Branca",
    category: "Camisa",
    description: "Algodão 100%, logo bordada",
    available_sizes: ["P", "M", "G"],
    photo_url: null,
    is_active: true
  },
  {
    id: "item-2",
    name: "Calça Helanca Azul",
    category: "Calça",
    description: "Tecido resistente, elástico na cintura",
    available_sizes: ["8", "10", "12", "14"],
    photo_url: null,
    is_active: true
  }
];
