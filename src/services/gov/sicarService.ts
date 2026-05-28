/**
 * Interface para SICAR (Cadastro Ambiental Rural)
 * Base URL: https://apigateway.conectagov.estaleiro.serpro.gov.br/sicar
 */
export interface SicarProperty {
  codigoImovel: string;
  status: string;
  areaTotal: number;
  areaPreservada: number;
  areaLegal: number;
  creditosCarbonoEstimados: number;
  valorMercadoEstimado: number;
}

export const sicarService = {
  /**
   * Busca dados de um imóvel rural via CPF/CNPJ
   * Nota: Exige credenciais Conecta gov.br (OAuth2).
   */
  async getPropertyByDocument(document: string): Promise<SicarProperty | null> {
    try {
      // Mock inicial de alta fidelidade para o "Banco de Carbono"
      // Em produção: fetch via OAuth2 Gateway
      return this.getMockSicarData(document);
    } catch (error) {
      console.error("SICAR API Error:", error);
      return null;
    }
  },

  /**
   * Calcula o potencial de crédito de carbono de uma unidade escolar ou rural
   * Baseado em 1 Crédito (CBIO/VERRA) por hectare preservado/ano (estimado)
   */
  calculateCarbonPotential(areaPreservadaHectares: number) {
    const tonsCo2PerHectare = 7.5; // Estimativa conservadora bioma Caatinga/Ceará
    const marketPricePerTon = 15.0; // USD
    const exchangeRate = 5.0; // BRL
    
    const credits = areaPreservadaHectares * tonsCo2PerHectare;
    const valueBRL = credits * marketPricePerTon * exchangeRate;
    
    return {
      credits,
      valueBRL
    };
  },

  /**
   * Mock Estratégico (DSI Simulada) para o Município de Santa Quitéria - CE
   */
  getMockSicarData(document: string): SicarProperty {
    const mockArea = 450.50; // Hectares
    const mockPreserved = 180.20;
    const { credits, valueBRL } = this.calculateCarbonPotential(mockPreserved);

    return {
      codigoImovel: "CE-2312205-E3D2FA90B",
      status: "ATIVO",
      areaTotal: mockArea,
      areaPreservada: mockPreserved,
      areaLegal: 90.10, // 20% no bioma Caatinga
      creditosCarbonoEstimados: credits,
      valorMercadoEstimado: valueBRL
    };
  }
};
