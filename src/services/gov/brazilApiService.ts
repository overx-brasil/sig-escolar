/**
 * BrazilAPI Service — Hub Unificado de Dados Públicos
 * Base: https://brasilapi.com.br/api
 * 
 * Endpoints integrados ao ecossistema SigEscolar v2.0:
 * ─────────────────────────────────────────────────────
 * CNPJ      → Validação Cadastral Municipal / Fornecedores PNCP
 * CEP v2    → Geolocalização de Escolas (lat/lng)
 * IBGE      → Dados Municipais e Estaduais (Ceará / Santa Quitéria)
 * Feriados  → Calendário Acadêmico Automatizado
 * ISBN      → Acervo da Biblioteca Escolar
 * Banks     → Validação de contas do FUNDEB / repasses
 * CPTEC     → Previsão meteorológica para transporte escolar
 * Taxas     → SELIC/CDI para cálculo de rendimento de fundos aplicados
 * Câmbio    → Conversão USD→BRL para valoração de créditos de carbono (VCM)
 * FIPE      → Patrimônio veicular da frota escolar
 * PIX       → Validação de participantes para repasses
 */

const BASE_URL = "https://brasilapi.com.br/api";

// ==================== TYPES ====================

export interface Holiday {
  date: string;
  name: string;
  type: string;
}

export interface AddressV2 {
  cep: string;
  state: string;
  city: string;
  neighborhood: string;
  street: string;
  location: {
    type: string;
    coordinates: {
      longitude: string;
      latitude: string;
    };
  };
}

export interface CNPJInfo {
  cnpj: string;
  razao_social: string;
  nome_fantasia: string;
  uf: string;
  municipio: string;
  bairro: string;
  logradouro: string;
  cep: string;
  situacao_cadastral: number;
  descricao_situacao_cadastral: string;
  cnae_fiscal: number;
  cnae_fiscal_descricao: string;
  data_inicio_atividade: string;
  capital_social: number;
  porte: string;
  natureza_juridica: string;
  qsa: Array<{
    nome_socio: string;
    qualificacao_socio: string;
    cnpj_cpf_do_socio: string;
  }>;
}

export interface IBGEMunicipio {
  nome: string;
  codigo_ibge: string;
}

export interface IBGEState {
  id: number;
  sigla: string;
  nome: string;
  regiao: {
    id: number;
    sigla: string;
    nome: string;
  };
}

export interface BankInfo {
  ispb: string;
  name: string;
  code: number | null;
  fullName: string;
}

export interface ISBNInfo {
  isbn: string;
  title: string;
  subtitle?: string;
  authors: string[];
  publisher: string;
  synopsis?: string;
  year?: number;
  format?: string;
  page_count?: number;
  subjects?: string[];
  cover_url?: string;
  provider: string;
}

export interface WeatherForecast {
  cidade: string;
  estado: string;
  atualizado_em: string;
  clima: Array<{
    data: string;
    condicao: string;
    condicao_desc: string;
    min: number;
    max: number;
    indice_uv: number;
  }>;
}

export interface TaxaInfo {
  nome: string;
  valor: number;
}

export interface CambioInfo {
  moeda: string;
  data: string;
  cotacoes: Array<{
    cotacao_compra: number;
    cotacao_venda: number;
    data_hora_cotacao: string;
    tipo_boletim: string;
  }>;
}

export interface FIPEVehicle {
  valor: string;
  marca: string;
  modelo: string;
  anoModelo: number;
  combustivel: string;
  codigoFipe: string;
  mesReferencia: string;
}

// ==================== SERVICE ====================

export const brazilApiService = {
  // ─── FERIADOS (Calendário Acadêmico) ───
  async getHolidays(year: number): Promise<Holiday[]> {
    try {
      const res = await fetch(`${BASE_URL}/feriados/v1/${year}`);
      if (!res.ok) throw new Error("Erro ao buscar feriados");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] Feriados Error:", error);
      return [];
    }
  },

  // ─── CEP v2 (Geolocalização de Escolas) ───
  async getCEPv2(cep: string): Promise<AddressV2 | null> {
    try {
      const cleanCep = cep.replace(/\D/g, "");
      const res = await fetch(`${BASE_URL}/cep/v2/${cleanCep}`);
      if (!res.ok) throw new Error("CEP não encontrado");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] CEP v2 Error:", error);
      return null;
    }
  },

  // ─── CEP v1 (Fallback sem geolocalização) ───
  async getCEP(cep: string) {
    try {
      const res = await fetch(`${BASE_URL}/cep/v1/${cep.replace(/\D/g, "")}`);
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] CEP Error:", error);
      return null;
    }
  },

  // ─── CNPJ (Validação Cadastral / Fornecedores PNCP) ───
  async getCNPJ(cnpj: string): Promise<CNPJInfo | null> {
    try {
      const cleanCnpj = cnpj.replace(/\D/g, "");
      const res = await fetch(`${BASE_URL}/cnpj/v1/${cleanCnpj}`);
      if (!res.ok) throw new Error("CNPJ não encontrado");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] CNPJ Error:", error);
      return null;
    }
  },

  // ─── IBGE Municípios (Lista de cidades por UF) ───
  async getMunicipiosByUF(siglaUF: string): Promise<IBGEMunicipio[]> {
    try {
      const res = await fetch(`${BASE_URL}/ibge/municipios/v1/${siglaUF}?providers=gov`);
      if (!res.ok) throw new Error("UF não encontrada");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] IBGE Municípios Error:", error);
      return [];
    }
  },

  // ─── IBGE Estados (UFs) ───
  async getEstados(): Promise<IBGEState[]> {
    try {
      const res = await fetch(`${BASE_URL}/ibge/uf/v1`);
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] IBGE UFs Error:", error);
      return [];
    }
  },

  // ─── BANKS (Validação de contas para repasses FUNDEB) ───
  async getBanks(): Promise<BankInfo[]> {
    try {
      const res = await fetch(`${BASE_URL}/banks/v1`);
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] Banks Error:", error);
      return [];
    }
  },

  async getBankByCode(code: number): Promise<BankInfo | null> {
    try {
      const res = await fetch(`${BASE_URL}/banks/v1/${code}`);
      if (!res.ok) throw new Error("Banco não encontrado");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] Bank Error:", error);
      return null;
    }
  },

  // ─── ISBN (Acervo Biblioteca Escolar) ───
  async getBookByISBN(isbn: string): Promise<ISBNInfo | null> {
    try {
      const cleanIsbn = isbn.replace(/\D/g, "");
      const res = await fetch(`${BASE_URL}/isbn/v1/${cleanIsbn}`);
      if (!res.ok) throw new Error("ISBN não encontrado");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] ISBN Error:", error);
      return null;
    }
  },

  // ─── CPTEC — Previsão Meteorológica (Transporte Escolar) ───
  async getWeatherForecast(cityCode: number, days: number = 6): Promise<WeatherForecast | null> {
    try {
      const res = await fetch(`${BASE_URL}/cptec/v1/clima/previsao/${cityCode}/${days}`);
      if (!res.ok) throw new Error("Previsão não encontrada");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] CPTEC Forecast Error:", error);
      return null;
    }
  },

  async searchCPTECCity(cityName: string) {
    try {
      const res = await fetch(`${BASE_URL}/cptec/v1/cidade/${encodeURIComponent(cityName)}`);
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] CPTEC City Search Error:", error);
      return [];
    }
  },

  // ─── TAXAS (SELIC/CDI — Rendimento dos Fundos Educacionais) ───
  async getTaxas(): Promise<TaxaInfo[]> {
    try {
      const res = await fetch(`${BASE_URL}/taxas/v1`);
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] Taxas Error:", error);
      return [];
    }
  },

  async getTaxaByName(sigla: string): Promise<TaxaInfo | null> {
    try {
      const res = await fetch(`${BASE_URL}/taxas/v1/${sigla}`);
      if (!res.ok) throw new Error("Taxa não encontrada");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] Taxa Error:", error);
      return null;
    }
  },

  // ─── CÂMBIO (Conversão USD/BRL — Créditos de Carbono VCM) ───
  async getCotacao(moeda: string, data: string): Promise<CambioInfo | null> {
    try {
      const res = await fetch(`${BASE_URL}/cambio/v1/cotacao/${moeda}/${data}`);
      if (!res.ok) throw new Error("Cotação não encontrada");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] Câmbio Error:", error);
      return null;
    }
  },

  // ─── FIPE (Patrimônio Veicular — Frota Escolar) ───
  async getFIPEPrice(codigoFipe: string): Promise<FIPEVehicle[] | null> {
    try {
      const res = await fetch(`${BASE_URL}/fipe/preco/v1/${codigoFipe}`);
      if (!res.ok) throw new Error("Veículo não encontrado");
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] FIPE Error:", error);
      return null;
    }
  },

  // ─── PIX Participantes (Validação para repasses) ───
  async getPIXParticipants() {
    try {
      const res = await fetch(`${BASE_URL}/pix/v1/participants`);
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] PIX Error:", error);
      return [];
    }
  },

  // ─── DDD (Validação de Telefones dos Responsáveis) ───
  async getDDD(ddd: number) {
    try {
      const res = await fetch(`${BASE_URL}/ddd/v1/${ddd}`);
      return await res.json();
    } catch (error) {
      console.error("[BrasilAPI] DDD Error:", error);
      return null;
    }
  },
};
