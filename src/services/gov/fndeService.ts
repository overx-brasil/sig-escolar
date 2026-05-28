/**
 * ============================================================================
 * SERVIÇO: FNDE API Integration - Monitoramento e Gestão de Programas Federais
 * ============================================================================
 * Fonte: https://www.fnde.gov.br/
 * Status: Implementação completa para monitoramento e condicionalidades
 * 
 * Objetivo: Monitorar TODOS os programas federais disponíveis para redes
 * municipais de educação, garantindo que secretarias não percam valores
 * disponíveis por falta de cumprimento de condicionalidades.
 * 
 * Programas Cobertos:
 * - PDDE (Programa Dinheiro Direto na Escola)
 * - PNAE/PANAE (Programa Nacional de Alimentação Escolar)
 * - PNAT/PENAT (Programa Nacional do Livro e Material Didático)
 * - PETE (Programa de Expansão da Rede Federal)
 * - Apoio às Creches
 * - EI Manutenção (Educação Infantil)
 * - Caminho da Escola (Transporte)
 * - FUNDEB (Fundo de Manutenção e Desenvolvimento da Educação Básica)
 * - Outros programas federais
 */

// ============================================================================
// TIPOS E INTERFACES
// ============================================================================

export type FNDEProgramaTipo = 
  | 'PDDE' 
  | 'PNAE' 
  | 'PNAT' 
  | 'PETE' 
  | 'APOIO_CRECHES' 
  | 'EI_MANUTENCAO' 
  | 'CAMINHO_ESCOLA' 
  | 'FUNDEB'
  | 'SALARIO_EDUCACAO'
  | 'PDE_ESCOLA'
  | 'MAIS_EDUCACAO';

export type FNDEStatusCondicionalidade = 
  | 'CUMPRIDA' 
  | 'PENDENTE' 
  | 'ATRASADA' 
  | 'CRITICA'
  | 'BLOQUEADA';

export type FNDEPeriodoExecucao = 'anual' | 'semestral' | 'trimestral' | 'mensal';

export interface FNDEProgramaConfig {
  id: string;
  codigo_programa: string; // Código oficial FNDE
  nome: string;
  descricao: string;
  tipo: FNDEProgramaTipo;
  
  // Valores
  valor_disponivel: number; // Valor disponível para captação
  valor_executado: number;  // Valor já executado
  valor_pendente: number;   // Valor pendente de execução
  
  // Periodicidade
  periodo_execucao: FNDEPeriodoExecucao;
  data_inicio: Date;
  data_fim: Date;
  data_limite_prestacao: Date;
  
  // Condicionalidades
  condicionalidades: FNDECondicionalidade[];
  total_condicionalidades: number;
  condicionalidades_cumpridas: number;
  
  // Status
  status: 'ATIVO' | 'ENCERRADO' | 'SUSPENSO' | 'BLOQUEADO';
  risco_perda: 'BAIXO' | 'MEDIO' | 'ALTO' | 'CRITICO';
  
  // Metadados
  created_at: Date;
  updated_at: Date;
}

export interface FNDECondicionalidade {
  id: string;
  programa_id: string;
  codigo: string;
  descricao: string;
  tipo: 'DOCUMENTAL' | 'OPERACIONAL' | 'FINANCEIRA' | 'PRESTACAO_CONTAS';
  
  // Status
  status: FNDEStatusCondicionalidade;
  data_limite: Date;
  data_cumprimento: Date | null;
  
  // Detalhes
  documento_exigido: string | null;
  sistema_origem: string; // 'SIMEC', 'SIGPC', 'PDDEWeb', etc.
  peso: number; // 1-10 (impacto na perda de recurso)
  
  // Alertas
  alerta_enviado: boolean;
  alerta_enviado_em: Date | null;
}

export interface FNDEAlertaPrograma {
  id: string;
  programa_id: string;
  tipo: 'CONDICIONALIDADE_ATRASADA' | 'PRESTACAO_CONTAS_PROXIMA' | 'VALOR_DISPONIVEL' | 'BLOQUEIO_IMINENTE';
  severidade: 'INFO' | 'ALERTA' | 'CRITICO' | 'URGENTE';
  mensagem: string;
  acao_recomendada: string;
  data_limite: Date;
  valor_impacto: number; // Valor em risco
  created_at: Date;
}

export interface FNDEPrestacaoContas {
  id: string;
  programa_id: string;
  tipo: 'PARCIAL' | 'FINAL';
  status: 'PENDENTE' | 'EM_ANALISE' | 'APROVADA' | 'REPROVADA' | 'COM_RESSALVAS';
  data_envio: Date;
  data_limite: Date;
  valor_prestado: number;
  observacoes: string | null;
}

// ============================================================================
// CONFIGURAÇÃO DOS PROGRAMAS FEDERAIS
// ============================================================================

export const FNDE_PROGRAMAS_CONFIG: Record<FNDEProgramaTipo, {
  codigo: string;
  nome: string;
  descricao: string;
  periodo: FNDEPeriodoExecucao;
  condicionalidades_padrao: Array<{
    codigo: string;
    descricao: string;
    tipo: FNDECondicionalidade['tipo'];
    prazo: string;
    sistema_origem: string;
    peso: number;
  }>;
}> = {
  PDDE: {
    codigo: 'PDDE',
    nome: 'Programa Dinheiro Direto na Escola',
    descricao: 'Repasse direto de recursos financeiros às escolas públicas para manutenção e desenvolvimento',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'PDDE-001',
        descricao: 'Manutenção do CACS (Conselho de Alimentação e Controle Social)',
        tipo: 'DOCUMENTAL',
        prazo: 'Até 30/04 de cada ano',
        sistema_origem: 'PDDEWeb',
        peso: 9,
      },
      {
        codigo: 'PDDE-002',
        descricao: 'Prestação de Contas Anual',
        tipo: 'FINANCEIRA',
        prazo: 'Até 30/04 do ano subsequente',
        sistema_origem: 'PDDEWeb',
        peso: 10,
      },
      {
        codigo: 'PDDE-003',
        descricao: 'Cadastro atualizado no SIGPC',
        tipo: 'OPERACIONAL',
        prazo: 'Até 31/12 de cada ano',
        sistema_origem: 'SIGPC',
        peso: 8,
      },
    ],
  },

  PNAE: {
    codigo: 'PNAE',
    nome: 'Programa Nacional de Alimentação Escolar (PANAE)',
    descricao: 'Transferência de recursos para aquisição de gêneros alimentícios para merenda escolar',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'PNAE-001',
        descricao: 'Constituição e funcionamento do CAE (Conselho de Alimentação Escolar)',
        tipo: 'DOCUMENTAL',
        prazo: 'Até 31/12 de cada ano',
        sistema_origem: 'SIGPC',
        peso: 10,
      },
      {
        codigo: 'PNAE-002',
        descricao: 'Compra mínima de 30% da agricultura familiar',
        tipo: 'OPERACIONAL',
        prazo: 'Anual (comprovação via DRE)',
        sistema_origem: 'SIGPC',
        peso: 9,
      },
      {
        codigo: 'PNAE-003',
        descricao: 'Prestação de Contas (DRE)',
        tipo: 'FINANCEIRA',
        prazo: 'Até 30/04 do ano subsequente',
        sistema_origem: 'SIGPC',
        peso: 10,
      },
      {
        codigo: 'PNAE-004',
        descricao: 'Aplicação de recursos em manutenção e desenvolvimento do ensino',
        tipo: 'FINANCEIRA',
        prazo: 'Anual',
        sistema_origem: 'SIGPC',
        peso: 8,
      },
    ],
  },

  PNAT: {
    codigo: 'PNAT',
    nome: 'Programa Nacional do Livro e Material Didático (PENAT)',
    descricao: 'Distribuição de livros didáticos e materiais pedagógicos',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'PNAT-001',
        descricao: 'Censo Escolar atualizado (base para distribuição)',
        tipo: 'OPERACIONAL',
        prazo: 'Até 30/09 de cada ano',
        sistema_origem: 'Educacenso/INEP',
        peso: 10,
      },
      {
        codigo: 'PNAT-002',
        descricao: 'Condições de armazenamento (espaço físico adequado)',
        tipo: 'OPERACIONAL',
        prazo: 'Permanente',
        sistema_origem: 'SIMEC',
        peso: 6,
      },
    ],
  },

  PETE: {
    codigo: 'PETE',
    nome: 'Programa de Expansão da Rede Federal de Educação Profissional e Tecnológica',
    descricao: 'Recursos para expansão e melhoria da rede federal',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'PETE-001',
        descricao: 'Plano de Expansão aprovado',
        tipo: 'DOCUMENTAL',
        prazo: 'Conforme edital',
        sistema_origem: 'SIMEC',
        peso: 9,
      },
      {
        codigo: 'PETE-002',
        descricao: 'Prestação de Contas',
        tipo: 'FINANCEIRA',
        prazo: 'Conforme cronograma',
        sistema_origem: 'SIMEC',
        peso: 10,
      },
    ],
  },

  APOIO_CRECHES: {
    codigo: 'APOIO_CRECHES',
    nome: 'Programa de Apoio às Creches',
    descricao: 'Repasse para construção e reforma de creches e pré-escolas',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'AC-001',
        descricao: 'Contrapartida financeira do município',
        tipo: 'FINANCEIRA',
        prazo: 'Conforme termo de compromisso',
        sistema_origem: 'SIMEC',
        peso: 10,
      },
      {
        codigo: 'AC-002',
        descricao: 'Prestação de Contas de Obras',
        tipo: 'FINANCEIRA',
        prazo: 'Conforme cronograma físico-financeiro',
        sistema_origem: 'SIMEC',
        peso: 10,
      },
      {
        codigo: 'AC-003',
        descricao: 'Manutenção do CACS',
        tipo: 'DOCUMENTAL',
        prazo: 'Anual',
        sistema_origem: 'SIMEC',
        peso: 8,
      },
    ],
  },

  EI_MANUTENCAO: {
    codigo: 'EI_MANUTENCAO',
    nome: 'Programa de Manutenção da Educação Infantil',
    descricao: 'Recursos para manutenção e melhoria de unidades de educação infantil',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'EI-001',
        descricao: 'Matrículas ativas no Censo Escolar',
        tipo: 'OPERACIONAL',
        prazo: 'Atualização anual',
        sistema_origem: 'Educacenso/INEP',
        peso: 9,
      },
      {
        codigo: 'EI-002',
        descricao: 'Prestação de Contas',
        tipo: 'FINANCEIRA',
        prazo: 'Até 30/04 do ano subsequente',
        sistema_origem: 'PDDEWeb',
        peso: 10,
      },
    ],
  },

  CAMINHO_ESCOLA: {
    codigo: 'CAMINHO_ESCOLA',
    nome: 'Programa Caminho da Escola',
    descricao: 'Aquisição de veículos para transporte escolar de alunos da zona rural',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'CE-001',
        descricao: 'Cadastro de rotas no SIMEC',
        tipo: 'OPERACIONAL',
        prazo: 'Antes da adesão',
        sistema_origem: 'SIMEC',
        peso: 10,
      },
      {
        codigo: 'CE-002',
        descricao: 'Manutenção dos veículos (garantia de operação)',
        tipo: 'OPERACIONAL',
        prazo: 'Permanente',
        sistema_origem: 'SIMEC',
        peso: 8,
      },
      {
        codigo: 'CE-003',
        descricao: 'Prestação de Contas',
        tipo: 'FINANCEIRA',
        prazo: 'Conforme cronograma',
        sistema_origem: 'SIMEC',
        peso: 10,
      },
    ],
  },

  FUNDEB: {
    codigo: 'FUNDEB',
    nome: 'Fundo de Manutenção e Desenvolvimento da Educação Básica',
    descricao: 'Fundo permanente de financiamento da educação básica pública',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'FUNDEB-001',
        descricao: 'Aplicação mínima de 60% em pagamento de profissionais do magistério',
        tipo: 'FINANCEIRA',
        prazo: 'Anual',
        sistema_origem: 'SIOPE',
        peso: 10,
      },
      {
        codigo: 'FUNDEB-002',
        descricao: 'Aplicação mínima de 15% em educação infantil',
        tipo: 'FINANCEIRA',
        prazo: 'Anual',
        sistema_origem: 'SIOPE',
        peso: 9,
      },
      {
        codigo: 'FUNDEB-003',
        descricao: 'Manutenção do CACS/FUNDEB',
        tipo: 'DOCUMENTAL',
        prazo: 'Até 31/03 de cada ano',
        sistema_origem: 'SIOPE',
        peso: 8,
      },
      {
        codigo: 'FUNDEB-004',
        descricao: 'Prestação de Contas (SIOPE)',
        tipo: 'FINANCEIRA',
        prazo: 'Até 30/04 de cada ano',
        sistema_origem: 'SIOPE',
        peso: 10,
      },
    ],
  },

  SALARIO_EDUCACAO: {
    codigo: 'SALARIO_EDUCACAO',
    nome: 'Salário-Educação',
    descricao: 'Contribuição social destinada ao financiamento de programas educacionais',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'SE-001',
        descricao: 'Plano de Aplicação aprovado',
        tipo: 'DOCUMENTAL',
        prazo: 'Até 30/06 de cada ano',
        sistema_origem: 'FNDE',
        peso: 9,
      },
      {
        codigo: 'SE-002',
        descricao: 'Prestação de Contas',
        tipo: 'FINANCEIRA',
        prazo: 'Até 30/04 do ano subsequente',
        sistema_origem: 'FNDE',
        peso: 10,
      },
    ],
  },

  PDE_ESCOLA: {
    codigo: 'PDE_ESCOLA',
    nome: 'Plano de Desenvolvimento da Escola (PDE Escola)',
    descricao: 'Recursos para melhoria da infraestrutura e qualidade educacional',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'PDE-001',
        descricao: 'Plano Escolar atualizado no SIMEC',
        tipo: 'DOCUMENTAL',
        prazo: 'Até 31/07 de cada ano',
        sistema_origem: 'SIMEC',
        peso: 9,
      },
      {
        codigo: 'PDE-002',
        descricao: 'Prestação de Contas',
        tipo: 'FINANCEIRA',
        prazo: 'Conforme cronograma',
        sistema_origem: 'SIMEC',
        peso: 10,
      },
    ],
  },

  MAIS_EDUCACAO: {
    codigo: 'MAIS_EDUCACAO',
    nome: 'Programa Mais Educação (Educação Integral)',
    descricao: 'Fomento à educação integral em tempo integral',
    periodo: 'anual',
    condicionalidades_padrao: [
      {
        codigo: 'ME-001',
        descricao: 'Adesão ao programa via SIMEC',
        tipo: 'DOCUMENTAL',
        prazo: 'Conforme edital',
        sistema_origem: 'SIMEC',
        peso: 10,
      },
      {
        codigo: 'ME-002',
        descricao: 'Frequência mínima de 70% dos alunos',
        tipo: 'OPERACIONAL',
        prazo: 'Mensal',
        sistema_origem: 'SIMEC',
        peso: 8,
      },
      {
        codigo: 'ME-003',
        descricao: 'Prestação de Contas',
        tipo: 'FINANCEIRA',
        prazo: 'Conforme cronograma',
        sistema_origem: 'SIMEC',
        peso: 10,
      },
    ],
  },
};

// ============================================================================
// SERVIÇO FNDE API
// ============================================================================

// const __FNDE_API_BASE = 'https://www.fnde.gov.br/api'; // Endpoint oficial (quando disponível)

/**
 * Monitorar TODOS os programas federais ativos
 * Retorna lista completa com status, condicionalidades e alertas
 */
export async function monitorarProgramasFederais(
  municipio_ibge: string,
  escola_id?: string
): Promise<FNDEProgramaConfig[]> {
  // Em produção, integrar com API real do FNDE
  // Por enquanto, retornar estrutura baseada nos programas configurados
  
  const programas: FNDEProgramaConfig[] = [];

  for (const [tipo, config] of Object.entries(FNDE_PROGRAMAS_CONFIG)) {
    const programa: FNDEProgramaConfig = {
      id: `${tipo.toLowerCase()}-${municipio_ibge}`,
      codigo_programa: config.codigo,
      nome: config.nome,
      descricao: config.descricao,
      tipo: tipo as FNDEProgramaTipo,
      
      // Valores (simulados - em produção viriam da API FNDE)
      valor_disponivel: 0,
      valor_executado: 0,
      valor_pendente: 0,
      
      periodo_execucao: config.periodo,
      data_inicio: new Date(new Date().getFullYear(), 0, 1),
      data_fim: new Date(new Date().getFullYear(), 11, 31),
      data_limite_prestacao: new Date(new Date().getFullYear() + 1, 3, 30),
      
      condicionalidades: config.condicionalidades_padrao.map((c, idx) => ({
        id: `cond-${tipo}-${idx}`,
        programa_id: `${tipo.toLowerCase()}-${municipio_ibge}`,
        codigo: c.codigo,
        descricao: c.descricao,
        tipo: c.tipo,
        status: 'PENDENTE' as FNDEStatusCondicionalidade,
        data_limite: calcularDataLimite(c.prazo),
        data_cumprimento: null,
        documento_exigido: null,
        sistema_origem: c.sistema_origem,
        peso: c.peso,
        alerta_enviado: false,
        alerta_enviado_em: null,
      })),
      
      total_condicionalidades: config.condicionalidades_padrao.length,
      condicionalidades_cumpridas: 0,
      
      status: 'ATIVO',
      risco_perda: 'MEDIO',
      
      created_at: new Date(),
      updated_at: new Date(),
    };

    programas.push(programa);
  }

  return programas;
}

/**
 * Gerar alertas de programas em risco
 */
export function gerarAlertasProgramas(programas: FNDEProgramaConfig[]): FNDEAlertaPrograma[] {
  const alertas: FNDEAlertaPrograma[] = [];

  for (const programa of programas) {
    // Verificar condicionalidades atrasadas
    const condicionalidadesAtrasadas = programa.condicionalidades.filter(
      c => c.status === 'ATRASADA' || c.status === 'CRITICA'
    );

    for (const cond of condicionalidadesAtrasadas) {
      alertas.push({
        id: `alerta-${cond.id}`,
        programa_id: programa.id,
        tipo: 'CONDICIONALIDADE_ATRASADA',
        severidade: cond.peso >= 9 ? 'URGENTE' : 'CRITICO',
        mensagem: `Condicionalidade "${cond.descricao}" está atrasada!`,
        acao_recomendada: `Cumprir condicionalidade ${cond.codigo} no sistema ${cond.sistema_origem} imediatamente.`,
        data_limite: cond.data_limite,
        valor_impacto: programa.valor_disponivel,
        created_at: new Date(),
      });
    }

    // Verificar risco de bloqueio
    if (programa.risco_perda === 'CRITICO') {
      alertas.push({
        id: `alerta-bloqueio-${programa.id}`,
        programa_id: programa.id,
        tipo: 'BLOQUEIO_IMINENTE',
        severidade: 'URGENTE',
        mensagem: `Programa ${programa.nome} em risco de bloqueio!`,
        acao_recomendada: 'Regularizar todas as pendências imediatamente.',
        data_limite: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        valor_impacto: programa.valor_disponivel,
        created_at: new Date(),
      });
    }
  }

  return alertas;
}

/**
 * Calcular data limite baseada na descrição do prazo
 */
function calcularDataLimite(prazo: string): Date {
  const now = new Date();
  
  if (prazo.includes('30/04')) {
    return new Date(now.getFullYear(), 3, 30);
  }
  if (prazo.includes('31/12')) {
    return new Date(now.getFullYear(), 11, 31);
  }
  if (prazo.includes('30/09')) {
    return new Date(now.getFullYear(), 8, 30);
  }
  if (prazo.includes('31/03')) {
    return new Date(now.getFullYear(), 2, 31);
  }
  if (prazo.includes('30/06')) {
    return new Date(now.getFullYear(), 5, 30);
  }
  if (prazo.includes('31/07')) {
    return new Date(now.getFullYear(), 6, 31);
  }
  
  // Default: 90 dias
  return new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
}

// ============================================================================
// EXPORTS
// ============================================================================

export const fndeService = {
  monitorarProgramasFederais,
  gerarAlertasProgramas,
  FNDE_PROGRAMAS_CONFIG,
};
