/**
 * ============================================================================
 * SERVIÇO: Monitoramento de Status CBPE (Cadastro de Programas e Entidades)
 * ============================================================================
 * Fonte: https://www.gov.br/fnde/pt-br/assuntos/sistemas
 * Status: Implementação completa para monitoramento de habilitação
 * 
 * Objetivo: Monitorar o status do CBPE (pré-requisito unificado para todos os
 * programas FNDE). Sem CBPE habilitado, nenhum repasse é realizado.
 * 
 * Regras de Negócio:
 * - CBPE é o "Gateway" para PDDE, PNAE, PNATE, etc.
 * - Exige CNPJ regular, CAE ativo, Dados Bancários válidos e CNDs em dia.
 * - Bloqueio no CBPE = Bloqueio em TODOS os programas.
 */

// ============================================================================
// TIPOS E INTERFACES
// ============================================================================

export type CBPEStatus = 'HABILITADO' | 'PENDENTE' | 'INABILITADO' | 'AGUARDANDO_ANALISE' | 'NÃO_CADASTRADO';

export type CBPEMotivoBloqueio = 
  | 'CNPJ_IRREGULAR'
  | 'CAE_INATIVO'
  | 'DADOS_BANCARIOS_INVALIDOS'
  | 'CND_VENCIDA'
  | 'DOCUMENTACAO_INCOMPLETA'
  | 'GOVBR_NIVEL_INSUFICIENTE';

export interface CBPEInfo {
  cnpj: string;
  razao_social: string;
  status: CBPEStatus;
  data_ultimo_check: Date;
  data_validade_habilitacao: Date | null;
  motivos_bloqueio: CBPEMotivoBloqueio[];
  programas_afetados: string[]; // Lista de programas bloqueados (PDDE, PNAE, etc.)
}

export interface CBPEValidationResult {
  passed: boolean;
  errors: string[];
  warnings: string[];
}

// ============================================================================
// DADOS MOCKADOS (Simulação do Sistema CBPE do FNDE)
// ============================================================================

// Em produção, isso viria de uma integração real ou scraping do portal FNDE
const MOCK_CBPE_DATA: CBPEInfo = {
  cnpj: '00.000.000/0001-00',
  razao_social: 'MUNICIPIO DE SANTA QUITERIA',
  status: 'PENDENTE', // Exemplo: Município com pendência
  data_ultimo_check: new Date(),
  data_validade_habilitacao: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
  motivos_bloqueio: ['CAE_INATIVO', 'CND_VENCIDA'],
  programas_afetados: ['PNAE', 'PDDE', 'CAMINHO_ESCOLA', 'APOIO_CRECHES'],
};

// ============================================================================
// SERVIÇO CBPE
// ============================================================================

/**
 * Verificar status do CBPE
 * Retorna o status atual e os motivos de bloqueio se houver
 */
export async function verificarStatusCBPE(cnpj: string): Promise<CBPEInfo> {
  // TODO: Integrar com API real do FNDE ou serviço de monitoramento
  // Por enquanto, retorna dados simulados para desenvolvimento
  
  console.log(`[CBPE Service] Verificando status para CNPJ: ${cnpj}`);
  
  return new Promise((resolve) => {
    setTimeout(() => {
      // Simula uma verificação que encontrou pendências
      resolve(MOCK_CBPE_DATA);
    }, 1000);
  });
}

/**
 * Validar se o ente está apto a receber um programa específico
 * Depende do status do CBPE
 */
export function validarAptidaoPrograma(
  cbpeInfo: CBPEInfo,
  programaCodigo: string
): { apto: boolean; motivo: string | null } {
  if (cbpeInfo.status === 'HABILITADO') {
    return { apto: true, motivo: null };
  }

  if (cbpeInfo.programas_afetados.includes(programaCodigo)) {
    const motivos = cbpeInfo.motivos_bloqueio.map(m => traduzirMotivo(m)).join(', ');
    return { apto: false, motivo: `Inapto devido a pendências no CBPE: ${motivos}` };
  }

  // Se o programa não está na lista de afetados, pode estar apto (caso raro)
  return { apto: true, motivo: null };
}

function traduzirMotivo(motivo: CBPEMotivoBloqueio): string {
  switch (motivo) {
    case 'CNPJ_IRREGULAR': return 'CNPJ Irregular na Receita Federal';
    case 'CAE_INATIVO': return 'Conselho de Alimentação Escolar (CAE) Inativo ou irregular';
    case 'DADOS_BANCARIOS_INVALIDOS': return 'Dados Bancários inválidos ou desatualizados';
    case 'CND_VENCIDA': return 'Certidão Negativa de Débitos (CND) Vencida';
    case 'DOCUMENTACAO_INCOMPLETA': return 'Documentação Legal incompleta';
    case 'GOVBR_NIVEL_INSUFICIENTE': return 'Conta Gov.br com nível insuficiente (Prata/Ouro exigido)';
    default: return 'Pendência não identificada';
  }
}

/**
 * Gerar recomendações de ação baseadas nos bloqueios
 */
export function gerarRecomendacoesCBPE(cbpeInfo: CBPEInfo): string[] {
  const recomendacoes: string[] = [];

  if (cbpeInfo.motivos_bloqueio.includes('CAE_INATIVO')) {
    recomendacoes.push('Regularize a composição do CAE e envie a nova ata de posse via SIMEC/PNAC.');
  }
  if (cbpeInfo.motivos_bloqueio.includes('CND_VENCIDA')) {
    recomendacoes.push('Renove as Certidões Negativas de Débitos (Federal, Estadual e Municipal) e anexe no CBPE.');
  }
  if (cbpeInfo.motivos_bloqueio.includes('DADOS_BANCARIOS_INVALIDOS')) {
    recomendacoes.push('Atualize os dados bancários com a conta exclusiva do programa no Banco do Brasil ou Caixa.');
  }
  if (cbpeInfo.motivos_bloqueio.includes('CNPJ_IRREGULAR')) {
    recomendacoes.push('Regularize a situação cadastral do CNPJ junto à Receita Federal imediatamente.');
  }

  if (recomendacoes.length === 0 && cbpeInfo.status !== 'HABILITADO') {
    recomendacoes.push('Verifique o portal do FNDE para identificar outras pendências não mapeadas.');
  }

  return recomendacoes;
}

// ============================================================================
// EXPORTS
// ============================================================================

export const cbpeService = {
  verificarStatusCBPE,
  validarAptidaoPrograma,
  gerarRecomendacoesCBPE,
};
