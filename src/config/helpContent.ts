export interface HelpSection {
  title: string;
  icon: string;
  description: string;
  steps?: string[];
  buttons?: { label: string; explanation: string }[];
  tips?: string[];
}

export const helpContent: Record<string, HelpSection> = {
  "/": {
    title: "Página Inicial",
    icon: "🏠",
    description: "Aqui você vê um resumo geral da sua escola ou da rede de ensino. Os números mostram quantos alunos, turmas e professores existem.",
    tips: [
      "Os cartões coloridos mostram informações importantes resumidas",
      "Se algum número aparecer em vermelho, significa que precisa de atenção",
      "Clique no menu lateral para ir para outras páginas",
    ],
  },
  "/escolas": {
    title: "Escolas",
    icon: "🏫",
    description: "Lista todas as escolas da rede municipal. Você pode ver detalhes de cada escola, como endereço, telefone e quantidade de alunos.",
    buttons: [
      { label: "Nova Escola", explanation: "Cadastra uma nova escola no sistema" },
      { label: "Exportar CSV", explanation: "Baixa uma planilha com os dados das escolas" },
    ],
    tips: ["Clique no nome da escola para ver mais detalhes"],
  },
  "/alunos": {
    title: "Alunos",
    icon: "👨‍🎓",
    description: "Lista de todos os alunos cadastrados. Aqui você pode buscar por nome, ver situação de matrícula e dados pessoais.",
    buttons: [
      { label: "Novo Aluno", explanation: "Cadastra um novo aluno no sistema" },
      { label: "Detectar Duplicidades", explanation: "Encontra alunos cadastrados mais de uma vez" },
      { label: "Exportar CSV", explanation: "Baixa uma planilha com todos os alunos" },
      { label: "Solicitar Exclusão (LGPD)", explanation: "Pede a remoção dos dados do aluno conforme a lei de proteção de dados" },
    ],
    tips: [
      "Use a barra de busca para encontrar alunos pelo nome",
      "O badge 'Dep.' indica que o aluno tem disciplinas em dependência",
    ],
  },
  "/turmas": {
    title: "Turmas",
    icon: "📚",
    description: "Mostra todas as turmas (salas de aula) por escola e ano letivo. Cada turma tem um nome, turno, série e lista de alunos.",
    buttons: [
      { label: "Nova Turma", explanation: "Cria uma turma nova" },
      { label: "Encerrar Período", explanation: "Bloqueia notas e frequência daquele bimestre — ninguém mais pode alterar" },
      { label: "Desbloquear", explanation: "Só a Secretaria pode reabrir um período que foi encerrado" },
    ],
    tips: ["Após encerrar o período, as notas ficam protegidas contra alterações acidentais"],
  },
  "/matriculas": {
    title: "Matrículas",
    icon: "📋",
    description: "Gerencia as matrículas dos alunos nas turmas. Aqui você matricula, transfere ou cancela a matrícula de um aluno.",
    buttons: [
      { label: "Nova Matrícula", explanation: "Vincula um aluno a uma turma" },
      { label: "Dispensar Disciplina", explanation: "Remove a obrigação de cursar uma disciplina específica" },
    ],
    tips: [
      "A coluna 'Dependências' mostra disciplinas que o aluno precisa recuperar",
      "Se o limite de dependências for excedido, o sistema avisa automaticamente",
    ],
  },
  "/frequencia": {
    title: "Frequência",
    icon: "📋",
    description: "Aqui você registra se cada aluno veio à aula. É como fazer a chamada na sala de aula, mas no computador.",
    steps: [
      "Escolha a turma no menu",
      "Escolha a data",
      "Marque 'Presente', 'Falta' ou 'Falta Justificada' para cada aluno",
      "Clique em 'Salvar Chamada'",
    ],
    buttons: [
      { label: "Salvar Chamada", explanation: "Grava a presença de todos os alunos daquele dia" },
      { label: "Exportar CSV", explanation: "Baixa uma planilha com os dados de frequência" },
      { label: "Exportar PDF", explanation: "Gera um documento para impressão" },
    ],
    tips: [
      "Alunos com ⚠ são infrequentes — têm muitas faltas",
      "Se o período estiver encerrado, aparece um cadeado 🔒 e não é possível alterar",
      "Você pode voltar a datas anteriores se esqueceu de registrar",
    ],
  },
  "/notas": {
    title: "Notas",
    icon: "📝",
    description: "Lance as notas dos alunos por bimestre e disciplina. O sistema calcula a média final automaticamente.",
    steps: [
      "Escolha a turma",
      "Escolha a disciplina",
      "Escolha o bimestre",
      "Digite a nota de cada aluno",
      "Clique em 'Salvar Notas'",
    ],
    buttons: [
      { label: "Salvar Notas", explanation: "Grava as notas digitadas" },
      { label: "Calcular Médias", explanation: "O sistema calcula a média de todos os bimestres" },
    ],
    tips: [
      "Disciplinas dispensadas aparecem como 'DISPENSADO' em cinza",
      "Se o período estiver encerrado, os campos ficam bloqueados",
      "A fórmula de cálculo pode ser configurada pelo administrador",
    ],
  },
  "/professores": {
    title: "Professores",
    icon: "👩‍🏫",
    description: "Lista todos os professores da rede. Você pode ver dados como formação, carga horária e escola vinculada.",
    buttons: [
      { label: "Novo Professor", explanation: "Cadastra um novo professor" },
      { label: "Exportar", explanation: "Baixa uma planilha com os dados dos professores" },
    ],
  },
  "/financeiro": {
    title: "Financeiro",
    icon: "💰",
    description: "Controle dos programas orçamentários e despesas da educação. Veja quanto já foi gasto de cada programa (PDDE, PNAE, FUNDEB, etc).",
    buttons: [
      { label: "Novo Programa", explanation: "Cadastra um novo programa orçamentário" },
      { label: "Nova Despesa", explanation: "Registra uma despesa realizada" },
      { label: "Imprimir Relatório", explanation: "Gera um documento impresso com o resumo financeiro" },
      { label: "CSV", explanation: "Baixa uma planilha com os dados" },
    ],
    tips: [
      "Alertas em vermelho indicam programas com orçamento quase esgotado",
      "Para despesas acima de R$ 500, é necessário anexar cotações de fornecedores (Lei 14.133)",
      "O gráfico de evolução compara o planejado com o realizado mês a mês",
    ],
  },
  "/merenda": {
    title: "Merenda Escolar",
    icon: "🍽️",
    description: "Gerencie o cardápio, estoque de alimentos, servimento de refeições e testes de aceitabilidade.",
    buttons: [
      { label: "Novo Cardápio", explanation: "Cadastra o cardápio da semana" },
      { label: "Registrar Servimento", explanation: "Informa quantos alunos comeram naquele dia" },
      { label: "Teste de Aceitabilidade", explanation: "Registra se os alunos gostaram do prato" },
    ],
    tips: [
      "Itens do estoque com prazo de validade próximo aparecem destacados",
      "O índice de aceitabilidade deve ser ≥ 85% para o prato ser considerado aprovado",
    ],
  },
  "/transporte": {
    title: "Transporte Escolar",
    icon: "🚌",
    description: "Rotas, veículos e alunos do transporte escolar. Veja o mapa das rotas e a lotação dos veículos.",
    tips: ["O mapa mostra as rotas e paradas do transporte escolar"],
  },
  "/biblioteca": {
    title: "Biblioteca",
    icon: "📖",
    description: "Controle de livros, empréstimos e devoluções. Veja quais livros estão disponíveis e quais estão emprestados.",
    buttons: [
      { label: "Novo Livro", explanation: "Cadastra um livro no acervo" },
      { label: "Novo Empréstimo", explanation: "Registra que um aluno pegou um livro emprestado" },
      { label: "Devolver", explanation: "Registra a devolução de um livro" },
    ],
    tips: ["Livros atrasados aparecem destacados em vermelho"],
  },
  "/fardamento": {
    title: "Fardamento",
    icon: "👕",
    description: "Controle de uniformes escolares — estoque, distribuição e catálogo de itens.",
    tips: ["Acompanhe quais alunos já receberam uniforme e quais ainda faltam"],
  },
  "/comunicados": {
    title: "Comunicados",
    icon: "📢",
    description: "Envie e receba comunicados para a rede escolar. Você pode enviar para todas as escolas ou apenas para uma específica.",
    buttons: [
      { label: "Novo Comunicado", explanation: "Cria um comunicado para os usuários do sistema" },
    ],
    tips: ["Comunicados urgentes aparecem em destaque"],
  },
  "/notificacoes": {
    title: "Notificações",
    icon: "🔔",
    description: "Todos os avisos que o sistema gerou automaticamente para você. Alertas de metas, frequência e prazos.",
    tips: [
      "Clique em uma notificação para ver os detalhes",
      "Notificações não lidas ficam destacadas",
    ],
  },
  "/busca-ativa": {
    title: "Busca Ativa",
    icon: "🔍",
    description: "Acompanhe os casos de alunos com muitas faltas que precisam de visita ou contato com a família.",
    buttons: [
      { label: "Verificar Infrequentes", explanation: "O sistema identifica automaticamente alunos com faltas excessivas" },
      { label: "Nova Ação", explanation: "Registra uma visita ou contato feito com a família" },
    ],
    tips: ["Casos em vermelho precisam de atenção urgente"],
  },
  "/documentos": {
    title: "Documentos",
    icon: "📄",
    description: "Gere documentos escolares como histórico escolar, declaração de matrícula, boletim e ficha individual.",
    buttons: [
      { label: "Gerar PDF", explanation: "Cria o documento para download ou impressão" },
    ],
    tips: ["Selecione o aluno e o tipo de documento que deseja gerar"],
  },
  "/planejamento": {
    title: "Planejamento de Aulas",
    icon: "📐",
    description: "Crie e organize seus planos de aula com objetivos, conteúdos, metodologia e habilidades da BNCC.",
    buttons: [
      { label: "Novo Plano", explanation: "Cria um planejamento de aula" },
    ],
    tips: [
      "As habilidades BNCC aparecem como badges azuis no planejamento",
      "Planos podem ter status: Rascunho, Publicado ou Revisão",
    ],
  },
  "/relatorios": {
    title: "Relatórios",
    icon: "📊",
    description: "Relatórios completos da rede: Índice SIG de Qualidade, ranking de escolas, frequência, matrículas e exportação de dados.",
    buttons: [
      { label: "Exportar PDF", explanation: "Gera um relatório em PDF para impressão" },
      { label: "Exportar CSV", explanation: "Baixa uma planilha com os dados" },
      { label: "Exportar Completo", explanation: "Baixa planilha com 17 colunas de dados dos alunos" },
    ],
    tips: ["Use os filtros por escola e ano letivo para refinar os relatórios"],
  },
  "/metas": {
    title: "Metas",
    icon: "🎯",
    description: "Defina e acompanhe metas educacionais por escola — frequência, aprovação, evasão e outras.",
    buttons: [
      { label: "Nova Meta", explanation: "Cria uma meta para acompanhamento" },
    ],
    tips: [
      "Metas em risco aparecem com alerta amarelo",
      "Metas atingidas ficam em verde",
    ],
  },
  "/configuracoes": {
    title: "Configurações",
    icon: "⚙️",
    description: "Configure o sistema: fórmulas de avaliação, alertas de infrequência, Educacenso, LGPD e integrações.",
    tips: [
      "As fórmulas de avaliação definem como a média é calculada",
      "Os alertas de infrequência definem depois de quantas faltas o sistema avisa",
    ],
  },
  "/gestao-usuarios": {
    title: "Gestão de Usuários",
    icon: "👥",
    description: "Cadastre e gerencie os usuários do sistema — diretores, professores, secretários e pais.",
    buttons: [
      { label: "Novo Usuário", explanation: "Cadastra um novo usuário no sistema" },
    ],
    tips: [
      "Cada usuário tem um perfil (papel) que define o que ele pode acessar",
      "Usuários desativados não conseguem mais entrar no sistema",
    ],
  },
  "/manual-desenvolvedor": {
    title: "Manual do Desenvolvedor",
    icon: "💻",
    description: "Documentação técnica completa para novos programadores. Inclui arquitetura, convenções de código, padrões obrigatórios e guia de debug.",
    tips: [
      "Use a busca para encontrar tópicos específicos rapidamente",
      "Cada seção pode ser expandida e recolhida individualmente",
      "Consulte também os arquivos ARCHITECTURE.md e CONTRIBUTING.md no repositório",
    ],
  },
  "/manual-usuario": {
    title: "Manual do Usuário",
    icon: "📖",
    description: "Guia completo de uso do SIG Escolar para a Secretaria de Educação. Organizado por módulos com perguntas e respostas.",
    tips: [
      "Navegue pelas abas para encontrar o módulo desejado",
      "Use a busca para encontrar uma dúvida específica",
      "Clique em 'Ir para o módulo' para acessar diretamente a funcionalidade",
    ],
  },
};
