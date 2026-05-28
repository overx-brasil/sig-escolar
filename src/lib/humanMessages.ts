/**
 * Dicionário de mensagens humanizadas para o SIG Escolar.
 * Lei VI + Bloco 0: nenhum texto técnico para o usuário final.
 */

export const MSG = {
  // Erros de rede
  NETWORK_ERROR: "Sem conexão com a internet. Seus dados estão salvos no aparelho.",
  TIMEOUT: "A internet está lenta. Estamos tentando novamente...",
  SERVER_ERROR: "Algo deu errado do nosso lado. Já estamos resolvendo.",

  // Auth
  AUTH_FAILED: "E-mail ou senha incorretos. Verifique e tente novamente.",
  SESSION_EXPIRED: "Por segurança, precisamos que entre novamente.",
  NO_PERMISSION: "Você não tem acesso a esta área. Fale com seu gestor.",
  TOO_MANY_ATTEMPTS: (minutos: number) =>
    `Muitas tentativas. Aguarde ${minutos} minutos ou redefina sua senha.`,

  // CRUD
  SAVED: "Salvo! ✓",
  UPDATED: "Alteração salva! ✓",
  DELETED: "Removido! ✓",
  SAVE_ERROR: "Não foi possível salvar. Tente novamente.",
  DELETE_CONFIRM: (item: string) =>
    `Tem certeza que deseja remover ${item}? Esta ação não pode ser desfeita.`,

  // Busca
  NO_RESULTS: "Nenhum resultado encontrado para essa busca.",
  EMPTY_LIST: (tipo: string) => `Ainda não há ${tipo} cadastrados.`,
  EMPTY_ACTION: (acao: string) => `Clique em "${acao}" para começar.`,

  // Loading
  LOADING: "Carregando...",
  LOADING_SLOW: "A internet está lenta. Buscando seus dados...",
  LOADING_FAIL: "Parece que há um problema de conexão.",

  // Offline
  OFFLINE_BANNER: "⚠️ Sem conexão — dados salvos no seu aparelho",
  SYNCING: "Sincronizando dados...",
  SYNCED: "Dados sincronizados ✓",

  // Específicos
  CHAMADA_SALVA: "Chamada registrada! ✓",
  NOTAS_SALVAS: "Notas salvas! ✓",
  MATRICULA_CONFIRMADA: "Matrícula confirmada! ✓",
  TRILHA_CONCLUIDA: "Trilha concluída! 🎉",
  BADGE_CONQUISTADO: (nome: string) => `Conquista desbloqueada: ${nome}! 🏆`,
  LEVEL_UP: (nivel: number, titulo: string) =>
    `Parabéns! Você subiu para o nível ${nivel} — ${titulo}!`,
} as const;

/**
 * Siglas com tooltip — componente helper.
 */
export const SIGLAS: Record<string, string> = {
  FUNDEB: "Fundo Nacional de Educação Básica",
  PME: "Plano Municipal de Educação",
  PNE: "Plano Nacional de Educação",
  PNAE: "Programa Nacional de Alimentação Escolar",
  PNATE: "Programa Nacional de Transporte Escolar",
  PDDE: "Programa Dinheiro Direto na Escola",
  IDEB: "Índice de Desenvolvimento da Educação Básica",
  "IEG-M": "Índice de Efetividade da Gestão Municipal",
  BNCC: "Base Nacional Comum Curricular",
  PEI: "Plano Educacional Individualizado",
  AEE: "Atendimento Educacional Especializado",
  ECA: "Estatuto da Criança e do Adolescente",
  LGPD: "Lei Geral de Proteção de Dados",
  MDE: "Manutenção e Desenvolvimento do Ensino (25% da receita)",
  CASEL: "Aprendizagem Social e Emocional (framework internacional)",
};
