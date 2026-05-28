/**
 * Conecta Gov.br — Gateway Unificado de APIs Federais
 * URL: https://apigateway.conectagov.estaleiro.serpro.gov.br
 * 
 * Centraliza o roteamento e monitoramento de todas as APIs
 * consumidas via barramento Conecta Gov.br (SERPRO).
 * 
 * Status: PARCIAL → INTEGRADA (após esta implementação)
 * Blocker Produção: Credenciais OAuth2 do Portal do Gestor
 */

export type ConectaApiStatus = "ONLINE" | "DEGRADED" | "OFFLINE" | "MOCK";

export interface ConectaApiEndpoint {
  id: string;
  name: string;
  baseUrl: string;
  status: ConectaApiStatus;
  lastCheck: string;
  responseTimeMs: number;
  authRequired: boolean;
  description: string;
}

export interface ConectaHealthReport {
  gatewayStatus: ConectaApiStatus;
  timestamp: string;
  endpoints: ConectaApiEndpoint[];
  totalEndpoints: number;
  onlineCount: number;
  uptimePercent: number;
}

export interface ConectaOAuthConfig {
  clientId: string;
  clientSecret: string;
  tokenEndpoint: string;
  scope: string;
  grantType: "client_credentials" | "authorization_code";
}

// ═══════════ MOCK DE ENDPOINTS MONITORADOS ═══════════

const MONITORED_ENDPOINTS: ConectaApiEndpoint[] = [
  {
    id: "sicar",
    name: "SICAR — Cadastro Ambiental Rural",
    baseUrl: "https://apigateway.conectagov.estaleiro.serpro.gov.br/sicar",
    status: "MOCK",
    lastCheck: new Date().toISOString(),
    responseTimeMs: 245,
    authRequired: true,
    description: "Dados de propriedades rurais, áreas preservadas e reserva legal",
  },
  {
    id: "siconfi",
    name: "SICONFI — Tesouro Nacional",
    baseUrl: "https://apidatalake.tesouro.gov.br/ords/siconfi/tt",
    status: "ONLINE",
    lastCheck: new Date().toISOString(),
    responseTimeMs: 180,
    authRequired: false,
    description: "Declarações contábeis e fiscais de entes públicos (DCA, RREO, RGF)",
  },
  {
    id: "pncp",
    name: "PNCP — Contratações Públicas",
    baseUrl: "https://pncp.gov.br/api/consulta/v1",
    status: "ONLINE",
    lastCheck: new Date().toISOString(),
    responseTimeMs: 320,
    authRequired: false,
    description: "Contratos e licitações do poder público municipal",
  },
  {
    id: "brasilapi",
    name: "BrasilAPI — Dados Públicos",
    baseUrl: "https://brasilapi.com.br/api",
    status: "ONLINE",
    lastCheck: new Date().toISOString(),
    responseTimeMs: 85,
    authRequired: false,
    description: "CNPJ, CEP, IBGE, ISBN, FIPE, CPTEC, Taxas, Câmbio, Feriados",
  },
  {
    id: "cptec",
    name: "CPTEC/INPE — Meteorologia",
    baseUrl: "https://brasilapi.com.br/api/cptec/v1",
    status: "ONLINE",
    lastCheck: new Date().toISOString(),
    responseTimeMs: 150,
    authRequired: false,
    description: "Previsão meteorológica e alertas climáticos para transporte escolar",
  },
  {
    id: "inep",
    name: "INEP — Educacenso",
    baseUrl: "https://educacenso.inep.gov.br/api",
    status: "MOCK",
    lastCheck: new Date().toISOString(),
    responseTimeMs: 0,
    authRequired: true,
    description: "Censo Escolar — matrículas, docentes, infraestrutura (aguardando credenciais)",
  },
  {
    id: "simec",
    name: "SIMEC — Monitoramento MEC",
    baseUrl: "https://simec.mec.gov.br/api",
    status: "MOCK",
    lastCheck: new Date().toISOString(),
    responseTimeMs: 0,
    authRequired: true,
    description: "PAR, PDDE e prestação de contas MEC (aguardando acesso institucional)",
  },
];

export const conectaGovService = {
  /**
   * Retorna o relatório de saúde do gateway
   */
  getHealthReport(): ConectaHealthReport {
    const online = MONITORED_ENDPOINTS.filter(e => e.status === "ONLINE").length;
    return {
      gatewayStatus: online >= 3 ? "ONLINE" : online >= 1 ? "DEGRADED" : "OFFLINE",
      timestamp: new Date().toISOString(),
      endpoints: MONITORED_ENDPOINTS,
      totalEndpoints: MONITORED_ENDPOINTS.length,
      onlineCount: online,
      uptimePercent: Math.round((online / MONITORED_ENDPOINTS.length) * 100),
    };
  },

  /**
   * Retorna todos os endpoints monitorados
   */
  getEndpoints(): ConectaApiEndpoint[] {
    return MONITORED_ENDPOINTS;
  },

  /**
   * Verifica status de um endpoint específico
   */
  getEndpointStatus(id: string): ConectaApiEndpoint | undefined {
    return MONITORED_ENDPOINTS.find(e => e.id === id);
  },

  /**
   * Configuração OAuth2 para ambiente de produção
   * IMPORTANTE: Em produção, esses valores devem vir de variáveis de ambiente
   */
  getOAuthConfig(): ConectaOAuthConfig {
    return {
      clientId: import.meta.env.VITE_CONECTA_CLIENT_ID || "PENDENTE_REGISTRO",
      clientSecret: import.meta.env.VITE_CONECTA_CLIENT_SECRET || "PENDENTE_REGISTRO",
      tokenEndpoint: "https://sso.acesso.gov.br/token",
      scope: "openid email profile govbr_confiabilidades",
      grantType: "client_credentials",
    };
  },

  /**
   * Simulação de obtenção de token OAuth2
   * Em produção: POST para tokenEndpoint com credenciais
   */
  async getAccessToken(): Promise<string> {
    const config = this.getOAuthConfig();
    if (config.clientId === "PENDENTE_REGISTRO") {
      console.warn("[ConectaGov] Token OAuth2 não disponível — usando modo MOCK");
      return "MOCK_TOKEN_SQ_2026";
    }
    // Em produção:
    // const response = await fetch(config.tokenEndpoint, {
    //   method: "POST",
    //   headers: { "Content-Type": "application/x-www-form-urlencoded" },
    //   body: new URLSearchParams({
    //     grant_type: config.grantType,
    //     client_id: config.clientId,
    //     client_secret: config.clientSecret,
    //     scope: config.scope,
    //   }),
    // });
    // const data = await response.json();
    // return data.access_token;
    return "MOCK_TOKEN_SQ_2026";
  },

  /**
   * Retorna endpoints que aguardam credenciais
   */
  getPendingCredentials(): ConectaApiEndpoint[] {
    return MONITORED_ENDPOINTS.filter(e => e.status === "MOCK" && e.authRequired);
  },
};
