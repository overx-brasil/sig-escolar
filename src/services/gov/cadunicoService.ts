/**
 * CadÚnico Serviços - Indicadores Familiares (Conecta Gov.br)
 * Documentação ODS 1 (Erradicação da Pobreza) & ODS 4 (Educação)
 * Fonte: https://www.gov.br/conecta/catalogo/apis/cadunico-servicos-indicadores-familiares
 * 
 * Permite que a escola faça o triage da família no ato da matrícula
 * - Situação cadastral
 * - Faixa de renda per capita e familiar (Critério de desempate de vagas/prioridade)
 * - Se a família é beneficiária do Bolsa Família
 */

export interface CadUnicoResponse {
  data_atualizacao: string;
  pessoa_cadastrada: boolean;
  cadastro_atualizado?: boolean;
  faixa_renda_per_capita?: {
    codigo: number;
    descricao: string; // 1: 0 a 109 | 2: 109,01 a 218 | 3: 218,01 a meio SM | 4: meio a 1 SM | 5: Superior a 1 SM
  };
  faixa_renda_familiar?: {
    codigo: number;
    descricao: string; // 1: 0 a 1 SM | ...
  };
  municipio?: {
    codigo_ibge: string;
    nome: string;
    uf: string;
  };
  caracteristicas_domicilio?: {
    codigo: number;
    descricao: string; // 1: Urbano | 2: Rural
  };
  idade?: number;
  beneficiario_bolsa_familia?: boolean;
}

export const cadunicoService = {
  /**
   * Consulta os dados do CadÚnico da pessoa através do CPF ou NIS.
   * Restrição: O órgão Cedente analisa solicitações em 30 dias.
   * Utilizando Mock data enquanto credenciais de produção não são emitidas via Dataprev/Conecta.
   */
  async consult(cpfOrNis: string): Promise<CadUnicoResponse | null> {
    const cleanId = cpfOrNis.replace(/[^\d]/g, "");
    
    console.log(`[CadÚnico] Consultando indicadores familiares para: ${cleanId}`);

    // Simulando tempo de resposta do Dataprev
    await new Promise(resolve => setTimeout(resolve, 800));

    // Mock Inteligente para testes (termina com 1 = Pobreza extrema / Bolsa família)
    if (cleanId.endsWith("1")) {
      return {
        data_atualizacao: new Date().toISOString(),
        pessoa_cadastrada: true,
        cadastro_atualizado: true,
        faixa_renda_per_capita: {
          codigo: 1,
          descricao: "De 0 até R$ 109",
        },
        faixa_renda_familiar: {
          codigo: 1,
          descricao: "De 0 a um salário-mínimo",
        },
        municipio: {
          codigo_ibge: "2312205",
          nome: "Santa Quitéria",
          uf: "CE",
        },
        caracteristicas_domicilio: {
          codigo: 1,
          descricao: "Urbano",
        },
        idade: 32,
        beneficiario_bolsa_familia: true,
      };
    }

    // Termina com 2 = Cadastrado, renda média, não recebe bolsa família
    if (cleanId.endsWith("2")) {
      return {
        data_atualizacao: new Date(Date.now() - 1000 * 60 * 60 * 24 * 300).toISOString(),
        pessoa_cadastrada: true,
        cadastro_atualizado: true, // Ainda nos 24 meses
        faixa_renda_per_capita: {
          codigo: 4,
          descricao: "De meio salário mínimo a um salário mínimo",
        },
        faixa_renda_familiar: {
          codigo: 3,
          descricao: "De dois salários-mínimos até três salários-mínimos",
        },
        municipio: {
          codigo_ibge: "2312205",
          nome: "Santa Quitéria",
          uf: "CE",
        },
        caracteristicas_domicilio: {
          codigo: 2,
          descricao: "Rural",
        },
        idade: 45,
        beneficiario_bolsa_familia: false,
      };
    }

    // Null para base não encontrada
    return null;
  }
};
