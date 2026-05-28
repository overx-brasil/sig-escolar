/**
 * ============================================================================
 * UTILITÁRIO: Relatório de Valores em Risco (Federal Funds Risk Report)
 * ============================================================================
 * Objetivo: Calcular e detalhar exatamente QUANTO dinheiro a prefeitura está
 * prestes a perder ou já perdeu por falta de cumprimento de condicionalidades.
 * 
 * Uso: Dashboard do Secretário / Reuniões com Prefeito
 */

import { FNDEProgramaConfig } from '@/services/gov/fndeService';

export interface RiskItem {
  programa: string;
  codigo: string;
  valor_total: number;
  valor_em_risco: number;
  motivo: string;
  severidade: 'CRITICO' | 'ALTO' | 'MEDIO';
  dias_para_perda: number;
}

export interface FederalFundsReport {
  data_geracao: Date;
  municipio: string;
  resumo: {
    total_disponivel: number;
    total_em_risco: number;
    total_bloqueado: number;
    programas_criticos: number;
  };
  itens_risco: RiskItem[];
  recomendacao_executiva: string;
}

/**
 * Gera relatório financeiro de risco federal
 */
export function gerarRelatorioRiscoFederal(
  programas: FNDEProgramaConfig[],
  municipio: string = 'Município'
): FederalFundsReport {
  const itens_risco: RiskItem[] = [];
  let total_em_risco = 0;
  let total_bloqueado = 0;
  let programas_criticos = 0;

  for (const prog of programas) {
    // Verificar condicionalidades atrasadas
    const cond_atrasadas = prog.condicionalidades.filter(
      c => c.status === 'ATRASADA' || c.status === 'CRITICA'
    );

    if (cond_atrasadas.length > 0) {
      const risco = prog.valor_disponivel;
      total_em_risco += risco;

      // Estimativa de dias para perda baseada no peso da condicionalidade
      const maior_peso = Math.max(...cond_atrasadas.map(c => c.peso));
      const dias_estimados = maior_peso >= 9 ? 15 : 30;

      itens_risco.push({
        programa: prog.nome,
        codigo: prog.codigo_programa,
        valor_total: prog.valor_disponivel,
        valor_em_risco: risco,
        motivo: cond_atrasadas.map(c => c.descricao).join('; '),
        severidade: maior_peso >= 9 ? 'CRITICO' : 'ALTO',
        dias_para_perda: dias_estimados,
      });

      if (maior_peso >= 9) programas_criticos++;
    }

    // Verificar programas já bloqueados
    if (prog.status === 'BLOQUEADO' || prog.status === 'SUSPENSO') {
      total_bloqueado += prog.valor_disponivel;
      itens_risco.push({
        programa: prog.nome,
        codigo: prog.codigo_programa,
        valor_total: prog.valor_disponivel,
        valor_em_risco: 0, // Já perdido/bloqueado
        motivo: 'Programa suspenso/bloqueado pelo FNDE',
        severidade: 'CRITICO',
        dias_para_perda: 0,
      });
      programas_criticos++;
    }
  }

  // Ordenar por severidade e valor
  itens_risco.sort((a, b) => {
    if (a.severidade === 'CRITICO' && b.severidade !== 'CRITICO') return -1;
    if (b.severidade === 'CRITICO' && a.severidade !== 'CRITICO') return 1;
    return b.valor_em_risco - a.valor_em_risco;
  });

  const recomendacao = total_em_risco > 0
    ? `Ação Imediata Necessária: R$ ${formatarMoeda(total_em_risco)} estão em risco de bloqueio nos próximos 30 dias. Regularize as pendências do CBPE e condicionalidades atrasadas.`
    : 'Situação Estável: Todos os programas federais estão com condicionalidades em dia. Nenhum recurso em risco imediato.';

  return {
    data_geracao: new Date(),
    municipio,
    resumo: {
      total_disponivel: programas.reduce((acc, p) => acc + p.valor_disponivel, 0),
      total_em_risco,
      total_bloqueado,
      programas_criticos,
    },
    itens_risco,
    recomendacao_executiva: recomendacao,
  };
}

function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default gerarRelatorioRiscoFederal;
