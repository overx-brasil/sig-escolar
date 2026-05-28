// MEC Gestão Presente — Data Transformation Utilities

export function cleanCPF(cpf: string | null | undefined): string {
  return (cpf || '').replace(/\D/g, '');
}

export function isValidCPF(cpf: string | null | undefined): boolean {
  const digits = cleanCPF(cpf);
  if (digits.length !== 11) return false;
  // Reject known invalid sequences (all same digit)
  if (/^(\d)\1{10}$/.test(digits)) return false;
  // First check digit
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(digits[i]) * (10 - i);
  let remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  if (remainder !== parseInt(digits[9])) return false;
  // Second check digit
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(digits[i]) * (11 - i);
  remainder = (sum * 10) % 11;
  if (remainder === 10) remainder = 0;
  return remainder === parseInt(digits[10]);
}

export function cleanCEP(cep: string | null | undefined): string {
  return (cep || '').replace(/\D/g, '');
}

export function cleanName(name: string | null | undefined): string {
  return (name || '').replace(/[^a-zA-ZÀ-ÿ\s]/g, '').trim();
}

export function formatDateBR(date: string | null | undefined): string {
  if (!date) return '';
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function mapGradeToMECStage(educationLevel: string, grade: string): number {
  if (educationLevel === 'Educação Infantil' && (grade.includes('Creche') || grade.includes('Berçário'))) return 1;
  if (educationLevel === 'Educação Infantil') return 2;
  if (educationLevel === 'Ensino Fundamental') {
    const num = parseInt(grade);
    if (!isNaN(num) && num <= 5) return 4;
    return 5;
  }
  if (educationLevel === 'Ensino Médio') return 6;
  if (educationLevel === 'EJA' && grade.includes('Fundamental')) return 7;
  if (educationLevel === 'EJA') return 8;
  return 4;
}

export function mapGradeToPeriod(grade: string): string {
  const num = parseInt(grade);
  if (!isNaN(num)) return `${num}º Ano`;
  if (grade.includes('Pré') || grade.includes('Pre')) return 'Pré-escola';
  if (grade.includes('Creche') || grade.includes('Berçário')) return 'Creche';
  return grade;
}

export function mapRaceColor(race: string | null | undefined): number {
  const map: Record<string, number> = {
    'Branca': 1, 'Preta': 2, 'Parda': 3, 'Amarela': 4, 'Indígena': 5, 'Não declarada': 0
  };
  return map[race || ''] ?? 0;
}

export function mapGender(gender: string | null | undefined): number {
  const map: Record<string, number> = {
    'Masculino': 1, 'Feminino': 2, 'Outro': 3, 'Não declarado': 0
  };
  return map[gender || ''] ?? 0;
}

export function mapOrganizationType(): number {
  return 1; // Série/Ano (padrão para ensino regular)
}

export interface StudentMEC {
  ESTUDANTE_CPF: string;
  ESTUDANTE_NU_NIS: string;
  ESTUDANTE_NOME: string;
  ESTUDANTE_NOME_SOCIAL: string;
  ESTUDANTE_DT_NASCIMENTO: string;
  ESTUDANTE_MAE_NOME: string;
  CO_ENTIDADE: string;
  NO_ENTIDADE: string;
  CO_MATRICULA_REDE: string;
  DATA_INICIO_PERIODO_LETIVO: string;
  DATA_INICIO_MATRICULA: string;
  NU_ANO_MATRICULA: number;
  ESTUDANTE_ETAPA_DE_ENSINO: number;
  TURMA_FORMA_ORGANIZACAO: number;
  TURMA_ORGANIZACAO_QUANTIDADE_TOTAL: number;
  ESTUDANTE_ANO_PERIODO: string;
  ESTUDANTE_E_MAIL: string;
  ESTUDANTE_INTEGRAL: number;
  ESTUDANTE_NU_RG: string;
  ESTUDANTE_ORGAO_EMISSOR_RG: string;
  ESTUDANTE_NU_CNH: string;
  ESTUDANTE_NU_CERTIDAO_NASCIMENTO: string;
  RESPONSAVEL_NU_CPF: string;
  RESPONSAVEL_NU_NIS: string;
  ESTUDANTE_DS_LOGRADOURO_RES: string;
  ESTUDANTE_BAIRRO_RES: string;
  ESTUDANTE_NU_ENDERECO_RES: string;
  ESTUDANTE_CEP_RES: string;
  ESTUDANTE_CO_MUNICIPIO_RES: string;
  ESTUDANTE_CO_UF_RES: string;
  ESTUDANTE_RACA_COR: number;
  ESTUDANTE_DEFICIENCIA_BAIXA_VISAO: number;
  ESTUDANTE_DEFICIENCIA_CEGUEIRA: number;
  ESTUDANTE_DEFICIENCIA_AUDITIVA: number;
  ESTUDANTE_DEFICIENCIA_FISICA: number;
  ESTUDANTE_DEFICIENCIA_INTELECTUAL: number;
  ESTUDANTE_DEFICIENCIA_SURDEZ: number;
  ESTUDANTE_DEFICIENCIA_SURDOCEGUEIRA: number;
  ESTUDANTE_DEFICIENCIA_MULTIPLA: number;
  ESTUDANTE_TRANSTORNO_ESPECTRO_AUTISTA: number;
  ESTUDANTE_ALTAS_HABILIDADES_SUPERDOTACAO: number;
  ESTUDANTE_GENERO: number;
  ESTUDANTE_PPL: number;
}

export function transformStudentToMEC(
  student: any,
  school: any,
  enrollment: any,
  classData: any,
  municipalityCode = '2312205'
): StudentMEC {
  return {
    ESTUDANTE_CPF: cleanCPF(student.cpf),
    ESTUDANTE_NU_NIS: student.nis || '',
    ESTUDANTE_NOME: cleanName(student.full_name),
    ESTUDANTE_NOME_SOCIAL: student.social_name || '',
    ESTUDANTE_DT_NASCIMENTO: formatDateBR(student.birth_date),
    ESTUDANTE_MAE_NOME: cleanName(student.mother_name),
    CO_ENTIDADE: school?.code_inep || '',
    NO_ENTIDADE: school?.name || '',
    CO_MATRICULA_REDE: student.mec_enrollment_code || '',
    DATA_INICIO_PERIODO_LETIVO: formatDateBR(enrollment?.school_year_start || '2026-02-03'),
    DATA_INICIO_MATRICULA: formatDateBR(enrollment?.enrollment_date || enrollment?.enrollment_start),
    NU_ANO_MATRICULA: enrollment?.academic_year || new Date().getFullYear(),
    ESTUDANTE_ETAPA_DE_ENSINO: mapGradeToMECStage(classData?.education_level || '', classData?.grade || ''),
    TURMA_FORMA_ORGANIZACAO: mapOrganizationType(),
    TURMA_ORGANIZACAO_QUANTIDADE_TOTAL: classData?.max_students || 30,
    ESTUDANTE_ANO_PERIODO: mapGradeToPeriod(classData?.grade || ''),
    ESTUDANTE_E_MAIL: student.email || '',
    ESTUDANTE_INTEGRAL: student.is_full_time ? 1 : 0,
    ESTUDANTE_NU_RG: student.rg || '',
    ESTUDANTE_ORGAO_EMISSOR_RG: student.rg_issuer || '',
    ESTUDANTE_NU_CNH: student.cnh || '',
    ESTUDANTE_NU_CERTIDAO_NASCIMENTO: student.birth_certificate || '',
    RESPONSAVEL_NU_CPF: cleanCPF(student.guardian_cpf),
    RESPONSAVEL_NU_NIS: student.guardian_nis || '',
    ESTUDANTE_DS_LOGRADOURO_RES: student.address_street || '',
    ESTUDANTE_BAIRRO_RES: student.address_neighborhood || '',
    ESTUDANTE_NU_ENDERECO_RES: student.address_number || '',
    ESTUDANTE_CEP_RES: cleanCEP(student.address_cep),
    ESTUDANTE_CO_MUNICIPIO_RES: municipalityCode,
    ESTUDANTE_CO_UF_RES: '23',
    ESTUDANTE_RACA_COR: mapRaceColor(student.race_color),
    ESTUDANTE_DEFICIENCIA_BAIXA_VISAO: student.def_baixa_visao ? 1 : 0,
    ESTUDANTE_DEFICIENCIA_CEGUEIRA: student.def_cegueira ? 1 : 0,
    ESTUDANTE_DEFICIENCIA_AUDITIVA: student.def_auditiva ? 1 : 0,
    ESTUDANTE_DEFICIENCIA_FISICA: student.def_fisica ? 1 : 0,
    ESTUDANTE_DEFICIENCIA_INTELECTUAL: student.def_intelectual ? 1 : 0,
    ESTUDANTE_DEFICIENCIA_SURDEZ: student.def_surdez ? 1 : 0,
    ESTUDANTE_DEFICIENCIA_SURDOCEGUEIRA: student.def_surdocegueira ? 1 : 0,
    ESTUDANTE_DEFICIENCIA_MULTIPLA: student.def_multipla ? 1 : 0,
    ESTUDANTE_TRANSTORNO_ESPECTRO_AUTISTA: student.def_tea ? 1 : 0,
    ESTUDANTE_ALTAS_HABILIDADES_SUPERDOTACAO: student.def_altas_habilidades ? 1 : 0,
    ESTUDANTE_GENERO: mapGender(student.gender),
    ESTUDANTE_PPL: student.is_ppl ? 1 : 0,
  };
}

export function transformStudentAEE(student: any, school: any, enrollment: any, classData: any, municipalityCode?: string): StudentMEC {
  const base = transformStudentToMEC(student, school, enrollment, classData, municipalityCode);
  return { ...base, ESTUDANTE_ETAPA_DE_ENSINO: 0 };
}

export interface ValidationResult {
  isValid: boolean;
  status: 'pronto' | 'parcial' | 'incompleto';
  missingRequired: string[];
  missingOptional: string[];
}

export function validateStudentMEC(student: any, school: any, enrollment: any, classData: any): ValidationResult {
  const missingRequired: string[] = [];
  const missingOptional: string[] = [];

  if (!student.cpf && !student.nis) missingRequired.push('CPF ou NIS');
  if (student.cpf && !isValidCPF(student.cpf)) missingRequired.push('CPF inválido (dígito verificador)');
  if (!student.full_name) missingRequired.push('Nome');
  if (!student.birth_date) missingRequired.push('Data de Nascimento');
  if (!student.mother_name) missingRequired.push('Nome da Mãe');
  if (!school?.code_inep) missingRequired.push('INEP da Escola');
  if (!enrollment?.enrollment_date && !enrollment?.enrollment_start) missingRequired.push('Data Início Matrícula');
  if (!classData?.education_level) missingRequired.push('Etapa de Ensino');
  if (!classData?.grade) missingRequired.push('Ano/Período');

  if (!student.address_street) missingOptional.push('Endereço');
  if (!student.race_color) missingOptional.push('Raça/Cor');
  if (!student.rg) missingOptional.push('RG');

  const status = missingRequired.length === 0 ? 'pronto' : missingRequired.length <= 2 ? 'parcial' : 'incompleto';
  return { isValid: missingRequired.length === 0, status, missingRequired, missingOptional };
}

export function validateTeacherMEC(teacher: any, school: any): ValidationResult {
  const missingRequired: string[] = [];
  const missingOptional: string[] = [];

  if (!teacher.cpf) missingRequired.push('CPF');
  if (teacher.cpf && !isValidCPF(teacher.cpf)) missingRequired.push('CPF inválido (dígito verificador)');
  if (!teacher.full_name) missingRequired.push('Nome');
  if (!teacher.birth_date) missingRequired.push('Data de Nascimento');
  if (!school?.code_inep) missingRequired.push('INEP da Escola');
  if (!teacher.education_level_code) missingRequired.push('Nível de Escolaridade');
  if (!teacher.mec_bond_type) missingRequired.push('Tipo de Vínculo');
  if (!teacher.mec_function_code) missingRequired.push('Função');
  if (!teacher.weekly_hours) missingRequired.push('Carga Horária');

  if (!teacher.email) missingOptional.push('E-mail');
  if (!teacher.race_color) missingOptional.push('Raça/Cor');

  const status = missingRequired.length === 0 ? 'pronto' : missingRequired.length <= 2 ? 'parcial' : 'incompleto';
  return { isValid: missingRequired.length === 0, status, missingRequired, missingOptional };
}

export const MEC_STUDENT_HEADERS = [
  'ESTUDANTE_CPF', 'ESTUDANTE_NU_NIS', 'ESTUDANTE_NOME', 'ESTUDANTE_NOME_SOCIAL',
  'ESTUDANTE_DT_NASCIMENTO', 'ESTUDANTE_MAE_NOME', 'CO_ENTIDADE', 'NO_ENTIDADE',
  'CO_MATRICULA_REDE', 'DATA_INICIO_PERIODO_LETIVO', 'DATA_INICIO_MATRICULA',
  'NU_ANO_MATRICULA', 'ESTUDANTE_ETAPA_DE_ENSINO', 'TURMA_FORMA_ORGANIZACAO',
  'TURMA_ORGANIZACAO_QUANTIDADE_TOTAL', 'ESTUDANTE_ANO_PERIODO', 'ESTUDANTE_E_MAIL',
  'ESTUDANTE_INTEGRAL', 'ESTUDANTE_NU_RG', 'ESTUDANTE_ORGAO_EMISSOR_RG',
  'ESTUDANTE_NU_CNH', 'ESTUDANTE_NU_CERTIDAO_NASCIMENTO', 'RESPONSAVEL_NU_CPF',
  'RESPONSAVEL_NU_NIS', 'ESTUDANTE_DS_LOGRADOURO_RES', 'ESTUDANTE_BAIRRO_RES',
  'ESTUDANTE_NU_ENDERECO_RES', 'ESTUDANTE_CEP_RES', 'ESTUDANTE_CO_MUNICIPIO_RES',
  'ESTUDANTE_CO_UF_RES', 'ESTUDANTE_RACA_COR', 'ESTUDANTE_DEFICIENCIA_BAIXA_VISAO',
  'ESTUDANTE_DEFICIENCIA_CEGUEIRA', 'ESTUDANTE_DEFICIENCIA_AUDITIVA',
  'ESTUDANTE_DEFICIENCIA_FISICA', 'ESTUDANTE_DEFICIENCIA_INTELECTUAL',
  'ESTUDANTE_DEFICIENCIA_SURDEZ', 'ESTUDANTE_DEFICIENCIA_SURDOCEGUEIRA',
  'ESTUDANTE_DEFICIENCIA_MULTIPLA', 'ESTUDANTE_TRANSTORNO_ESPECTRO_AUTISTA',
  'ESTUDANTE_ALTAS_HABILIDADES_SUPERDOTACAO', 'ESTUDANTE_GENERO', 'ESTUDANTE_PPL',
];

export function studentMECToRow(s: StudentMEC): (string | number)[] {
  return MEC_STUDENT_HEADERS.map(h => (s as any)[h] ?? '');
}

export function exportStudentsMECCsv(students: StudentMEC[], filename = 'estudantes_mec.csv') {
  const bom = "\uFEFF";
  const csv = bom + [
    MEC_STUDENT_HEADERS.join(";"),
    ...students.map(s => studentMECToRow(s).map(v => String(v)).join(";"))
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
