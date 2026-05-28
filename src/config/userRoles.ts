export const ROLES = [
  { value: "secretaria_educacao", label: "Secretaria de Educação", color: "bg-blue-900 text-white" },
  { value: "diretor", label: "Diretor", color: "bg-blue-600 text-white" },
  { value: "secretario_escolar", label: "Sec. Escolar", color: "bg-green-600 text-white" },
  { value: "professor", label: "Professor", color: "bg-orange-500 text-white" },
  { value: "monitor", label: "Monitor", color: "bg-yellow-500 text-black" },
  { value: "pai_responsavel", label: "Pais/Resp.", color: "bg-gray-400 text-black" },
  { value: "contador", label: "Contador", color: "bg-purple-600 text-white" },
  { value: "bibliotecario", label: "Bibliotecário", color: "bg-pink-500 text-white" },
  { value: "presidente_cae", label: "Presidente CAE", color: "bg-amber-600 text-white" },
  { value: "conselheiro_fundeb", label: "Conselheiro FUNDEB", color: "bg-teal-600 text-white" },
  { value: "presidente_cme", label: "Presidente CME", color: "bg-indigo-600 text-white" },
  { value: "coordenador_transporte", label: "Coord. Transporte", color: "bg-cyan-700 text-white" },
  { value: "nutricionista", label: "Nutricionista", color: "bg-lime-600 text-white" },
  { value: "coordenador_pedagogico", label: "Coord. Pedagógico", color: "bg-rose-600 text-white" },
  { value: "psicologo", label: "Psicólogo", color: "bg-violet-600 text-white" },
  { value: "assistente_social", label: "Assistente Social", color: "bg-emerald-700 text-white" },
  { value: "desenvolvedor", label: "Desenvolvedor", color: "bg-gray-800 text-white" },
];

export const ROLE_DESCRIPTIONS: Record<string, string> = {
  secretaria_educacao: "Acesso total a todas as escolas, relatórios e configurações",
  diretor: "Gestão completa de uma unidade escolar",
  secretario_escolar: "Matrículas, documentos e frequência",
  professor: "Frequência, notas, planejamento e conteúdos",
  monitor: "Frequência e pareceres do contraturno",
  pai_responsavel: "Consulta de notas, frequência e comunicados",
  contador: "Módulo financeiro da escola",
  bibliotecario: "Acervo e empréstimos",
  presidente_cae: "Acesso a cardápios, fichas técnicas e teste de aceitabilidade",
  conselheiro_fundeb: "Parecer e análise de contas — matrículas, transporte e repasses FUNDEB",
  presidente_cme: "Ratifica atos do Secretário — acesso equivalente à Secretaria de Educação",
  coordenador_transporte: "Gestão de rotas, veículos, motoristas e frequência do transporte escolar",
  nutricionista: "Cardápios, fichas técnicas, controle de estoque e teste de aceitabilidade",
  coordenador_pedagogico: "Acompanhamento pedagógico, planejamento, formações e metas",
  psicologo: "Triagem, encaminhamentos e acompanhamento de saúde mental dos alunos",
  assistente_social: "Busca ativa, encaminhamentos intersetoriais e apoio a alunos em vulnerabilidade",
  desenvolvedor: "Acesso total ao sistema para desenvolvimento e manutenção",
};

export const MODULES = [
  "escolas", "alunos", "professores", "turmas", "matriculas", "frequencia",
  "notas", "financeiro", "merenda", "transporte", "biblioteca", "busca_ativa",
  "relatorios", "documentos", "comunicados", "vagas", "auditoria", "usuarios", "configuracoes",
];

export const MODULE_LABELS: Record<string, string> = {
  escolas: "Escolas", alunos: "Alunos", professores: "Professores/Servidores",
  turmas: "Turmas", matriculas: "Matrículas", frequencia: "Frequência",
  notas: "Notas e Avaliações", financeiro: "Financeiro", merenda: "Merenda Escolar",
  transporte: "Transporte", biblioteca: "Biblioteca", busca_ativa: "Busca Ativa",
  relatorios: "Relatórios", documentos: "Documentos", comunicados: "Comunicados",
  vagas: "Gestão de Vagas", auditoria: "Auditoria", usuarios: "Usuários", configuracoes: "Configurações",
};

export function getRoleBadge(role: string) {
  const r = ROLES.find(r => r.value === role);
  if (r) {
    return { label: r.label, color: r.color, found: true };
  }
  return { label: role, color: "", found: false };
}
