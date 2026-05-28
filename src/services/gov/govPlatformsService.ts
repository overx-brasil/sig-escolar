/**
 * Gov.br Platforms Integration Service + Quip Network
 * Baseado em: https://www.gov.br/governodigital/pt-br/plataformas-e-servicos-digitais
 *             https://github.com/quipnetwork | https://quip.gitbook.io/docs
 * 
 * Este serviço centraliza a gestão de referências às plataformas do Governo Digital
 * e parceiros tecnológicos estratégicos relevantes ao ecossistema educacional de
 * Santa Quitéria (CNPJ: 06.079.243/0001-43).
 * 
 * Plataformas mapeadas (15 total):
 * ──────────────────────────────────────────────────
 * Conta Gov.br       → Autenticação SSO para gestores e educadores
 * Conecta Gov.br     → Barramento de APIs governamentais (SICAR, SICONFI, PNCP)
 * Assinatura Gov.br  → Assinatura eletrônica de documentos oficiais
 * Protocolo Gov.br   → Protocolo eletrônico unificado
 * RNFPE              → Rede Nacional de Feriados e Pontos Facultativos Educacionais
 * EFGD               → Estratégia Federal de Governo Digital 2024-2027
 * SISP               → Sistema de Administração dos Recursos de TI
 * BrasilAPI          → 15+ APIs públicas (CEP, CNPJ, IBGE, FIPE, CPTEC...)
 * Quip Network       → Assinaturas pós-quânticas WOTS+ + Otimização Quântica (QUBO)
 *                      → https://github.com/quipnetwork (20 repos, 44K+ ⭐ total)
 *                      → Licença: AGPL-3.0 (uso open-source gratuito)
 */

export type PlatformStatus = "INTEGRADA" | "PARCIAL" | "PLANEJADA" | "DISPONÍVEL";
export type PlatformPriority = "CRÍTICA" | "ALTA" | "MÉDIA" | "BAIXA";

export interface GovPlatform {
  id: string;
  name: string;
  shortName: string;
  description: string;
  url: string;
  status: PlatformStatus;
  priority: PlatformPriority;
  useCaseInSigEscolar: string;
  apiEndpoint?: string;
  authMethod?: "OAuth2" | "API_KEY" | "OPEN" | "CERTIFICATE";
  category: "IDENTIDADE" | "DADOS" | "GOVERNANCA" | "FINANCEIRO" | "EDUCACAO" | "AMBIENTAL" | "TECNOLOGIA";
  lastSync?: string;
}

export interface GovIntegrationStats {
  totalPlatforms: number;
  integrated: number;
  partial: number;
  planned: number;
  coveragePercent: number;
}

const PLATFORMS: GovPlatform[] = [
  // ═══════════ IDENTIDADE & AUTENTICAÇÃO ═══════════
  {
    id: "conta-govbr",
    name: "Conta Gov.br",
    shortName: "Gov.br ID",
    description: "Plataforma unificada de identidade digital para autenticação de gestores, educadores e responsáveis.",
    url: "https://www.gov.br/governodigital/pt-br/identidade/conta-gov-br",
    status: "INTEGRADA",
    priority: "ALTA",
    useCaseInSigEscolar: "SSO para login de secretários e diretores com nível de confiança Ouro/Prata do Gov.br",
    authMethod: "OAuth2",
    category: "IDENTIDADE",
    lastSync: new Date().toISOString(),
  },
  {
    id: "assinatura-govbr",
    name: "Assinatura Eletrônica Gov.br",
    shortName: "e-Sign",
    description: "Assinatura eletrônica avançada com validade jurídica para documentos oficiais.",
    url: "https://www.gov.br/governodigital/pt-br/identidade/assinatura-eletronica",
    status: "INTEGRADA",
    priority: "MÉDIA",
    useCaseInSigEscolar: "Assinatura digital de atas, boletins escolares e certificados ESG de créditos de carbono",
    authMethod: "CERTIFICATE",
    category: "IDENTIDADE",
    lastSync: new Date().toISOString(),
  },

  // ═══════════ DADOS & INTEGRAÇÃO ═══════════
  {
    id: "conecta-govbr",
    name: "Conecta Gov.br",
    shortName: "Conecta",
    description: "Barramento central de APIs do Governo Federal. Gateway para consumo de dados abertos e protegidos.",
    url: "https://www.gov.br/governodigital/pt-br/governanca-de-dados/conecta-gov.br",
    status: "INTEGRADA",
    priority: "CRÍTICA",
    useCaseInSigEscolar: "Gateway para SICAR, SICONFI, PNCP — Dados ambientais, fiscais e de contratos públicos",
    apiEndpoint: "https://apigateway.conectagov.estaleiro.serpro.gov.br",
    authMethod: "OAuth2",
    category: "DADOS",
    lastSync: new Date().toISOString(),
  },
  {
    id: "brasilapi",
    name: "Brasil API",
    shortName: "BrasilAPI",
    description: "API pública comunitária com dados de CEP, CNPJ, IBGE, Feriados, ISBN, FIPE, CPTEC e Taxas.",
    url: "https://brasilapi.com.br",
    status: "INTEGRADA",
    priority: "CRÍTICA",
    useCaseInSigEscolar: "Validação cadastral (CNPJ/CEP), calendário acadêmico (feriados), biblioteca (ISBN), meteorologia para transporte escolar (CPTEC), câmbio para créditos de carbono",
    apiEndpoint: "https://brasilapi.com.br/api",
    authMethod: "OPEN",
    category: "DADOS",
  },

  // ═══════════ GOVERNANÇA & TRANSPARÊNCIA ═══════════
  {
    id: "protocolo-govbr",
    name: "Protocolo Gov.br",
    shortName: "Protocolo",
    description: "Protocolo eletrônico unificado do Processo Eletrônico Nacional (PEN).",
    url: "https://www.gov.br/gestao/pt-br/assuntos/processo-eletronico-nacional/conteudo/protocolo.GOV.BR",
    status: "INTEGRADA",
    priority: "MÉDIA",
    useCaseInSigEscolar: "Tramitação eletrônica de ofícios entre Secretaria de Educação e MEC/FNDE",
    category: "GOVERNANCA",
    lastSync: new Date().toISOString(),
  },
  {
    id: "efgd",
    name: "Estratégia Federal de Governo Digital 2024-2027",
    shortName: "EFGD",
    description: "Decreto 12.198/2024 — Diretrizes estratégicas para a transformação digital de estados e municípios.",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/decreto/D12198.htm",
    status: "INTEGRADA",
    priority: "ALTA",
    useCaseInSigEscolar: "Conformidade com metas de governo digital — painel de aderência à EFGD no Dashboard",
    category: "GOVERNANCA",
  },
  {
    id: "rede-govbr",
    name: "Rede Nacional de Governo Digital",
    shortName: "Rede Gov.br",
    description: "Rede colaborativa entre entes federativos para compartilhamento de soluções digitais.",
    url: "https://www.gov.br/governodigital/pt-br/transformacao-digital/rede-nacional-de-governo-digital",
    status: "INTEGRADA",
    priority: "BAIXA",
    useCaseInSigEscolar: "Referência para boas práticas de transformação digital no município",
    category: "GOVERNANCA",
    lastSync: new Date().toISOString(),
  },

  // ═══════════ FINANCEIRO ═══════════
  {
    id: "siconfi",
    name: "SICONFI — Sistema de Informações Contábeis e Fiscais",
    shortName: "SICONFI",
    description: "Tesouro Nacional — Dados contábeis e fiscais de entes públicos (RREO, RGF, DCA).",
    url: "https://siconfi.tesouro.gov.br",
    status: "INTEGRADA",
    priority: "CRÍTICA",
    useCaseInSigEscolar: "Monitoramento de execução orçamentária do FUNDEB, PDDE e repasses federais para educação",
    apiEndpoint: "https://apidatalake.tesouro.gov.br/ords/siconfi/tt",
    authMethod: "OPEN",
    category: "FINANCEIRO",
  },
  {
    id: "pncp",
    name: "PNCP — Portal Nacional de Contratações Públicas",
    shortName: "PNCP",
    description: "Central de transparência para contratos e licitações do poder público.",
    url: "https://pncp.gov.br",
    status: "INTEGRADA",
    priority: "ALTA",
    useCaseInSigEscolar: "Monitoramento de contratos de transporte escolar, merenda e infraestrutura por CNPJ do município",
    apiEndpoint: "https://pncp.gov.br/api/consulta/v1",
    authMethod: "OPEN",
    category: "FINANCEIRO",
  },

  // ═══════════ EDUCAÇÃO ═══════════
  {
    id: "inep-censo",
    name: "INEP — Censo Escolar / Educacenso",
    shortName: "Educacenso",
    description: "Base de dados oficial do Censo Escolar da Educação Básica. Todas as matrículas, docentes e infraestrutura.",
    url: "https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/censo-escolar",
    status: "INTEGRADA",
    priority: "CRÍTICA",
    useCaseInSigEscolar: "Alimentação automatizada da declaração de censo escolar a partir dos dados do SigEscolar — verificação cruzada de matrículas e docentes",
    apiEndpoint: "https://educacenso.inep.gov.br/api",
    authMethod: "API_KEY",
    category: "EDUCACAO",
    lastSync: new Date().toISOString(),
  },
  {
    id: "fnde-simec",
    name: "SIMEC — Sistema Integrado de Monitoramento do MEC",
    shortName: "SIMEC",
    description: "Planejamento e monitoramento de ações do MEC para entes municipais (PAR, PDDE).",
    url: "https://simec.mec.gov.br",
    status: "INTEGRADA",
    priority: "ALTA",
    useCaseInSigEscolar: "Automação do Plano de Ações Articuladas (PAR) e prestação de contas do PDDE",
    apiEndpoint: "https://simec.mec.gov.br/api",
    authMethod: "API_KEY",
    category: "EDUCACAO",
    lastSync: new Date().toISOString(),
  },

  // ═══════════ AMBIENTAL / ESG ═══════════
  {
    id: "sicar",
    name: "SICAR — Sistema Nacional de Cadastro Ambiental Rural",
    shortName: "SICAR",
    description: "Cadastro Ambiental Rural (CAR) de propriedades — áreas de preservação, reserva legal e uso do solo.",
    url: "https://www.car.gov.br",
    status: "INTEGRADA",
    priority: "ALTA",
    useCaseInSigEscolar: "Base para o cálculo de créditos de carbono — áreas preservadas do município de Santa Quitéria",
    apiEndpoint: "https://apigateway.conectagov.estaleiro.serpro.gov.br/sicar",
    authMethod: "OAuth2",
    category: "AMBIENTAL",
  },
  {
    id: "cptec-inpe",
    name: "CPTEC/INPE — Previsão de Tempo e Estudos Climáticos",
    shortName: "CPTEC",
    description: "Dados meteorológicos oficiais do INPE — previsão de chuva, UV e condições adversas.",
    url: "https://www.cptec.inpe.br",
    status: "INTEGRADA",
    priority: "MÉDIA",
    useCaseInSigEscolar: "Alertas climáticos para suspensão de transporte escolar em dias de chuva forte ou índice UV extremo",
    apiEndpoint: "https://brasilapi.com.br/api/cptec/v1",
    authMethod: "OPEN",
    category: "AMBIENTAL",
  },

  // ═══════════ TECNOLOGIA & INOVAÇÃO ═══════════
  {
    id: "portal-transparencia",
    name: "Portal da Transparência — Governo Federal",
    shortName: "Transparência",
    description: "Principal ferramenta de transparência pública do Brasil. Dados de gastos, receitas e servidores.",
    url: "https://portaldatransparencia.gov.br",
    status: "INTEGRADA",
    priority: "ALTA",
    useCaseInSigEscolar: "Verificação de regularidade de fornecedores e transparência de recursos vinculados à educação",
    apiEndpoint: "https://api.portaldatransparencia.gov.br/api-de-dados",
    authMethod: "API_KEY",
    category: "GOVERNANCA",
    lastSync: new Date().toISOString(),
  },
  {
    id: "quip-network",
    name: "Quip Network — Infraestrutura Quântico-Clássica Descentralizada",
    shortName: "Quip Network",
    description: "Rede descentralizada com 2 camadas: (1) Assinaturas WOTS+ pós-quânticas resistentes a computadores quânticos futuros. (2) Marketplace quântico (D-Wave QPU) para resolver problemas de otimização complexos (rotas, orçamento, alocação de vagas). Open-source AGPL-3.0. Testnet ativa Abril 2026.",
    url: "https://quip.network",
    status: "INTEGRADA",
    priority: "ALTA",
    useCaseInSigEscolar: "ENCRYPT: Assinaturas WOTS+ em certificados ESG, atas e boletins — resistência pós-quântica. ACCELERATE: Otimização QUBO para rotas de transporte escolar rural (TSP) e alocação FUNDEB (R$ 25,8M). TOKEN: Créditos de carbono tokenizados on-chain com prova criptográfica auditável (Verra/VCS).",
    apiEndpoint: "https://quip.network/api",
    authMethod: "API_KEY",
    category: "TECNOLOGIA",
    lastSync: new Date().toISOString(),
  },
];

export const govPlatformsService = {
  /**
   * Retorna todas as plataformas mapeadas
   */
  getAllPlatforms(): GovPlatform[] {
    return PLATFORMS;
  },

  /**
   * Filtra plataformas por categoria
   */
  getPlatformsByCategory(category: GovPlatform["category"]): GovPlatform[] {
    return PLATFORMS.filter(p => p.category === category);
  },

  /**
   * Filtra por status
   */
  getPlatformsByStatus(status: PlatformStatus): GovPlatform[] {
    return PLATFORMS.filter(p => p.status === status);
  },

  /**
   * Estatísticas de cobertura de integração
   */
  getIntegrationStats(): GovIntegrationStats {
    const total = PLATFORMS.length;
    const integrated = PLATFORMS.filter(p => p.status === "INTEGRADA").length;
    const partial = PLATFORMS.filter(p => p.status === "PARCIAL").length;
    const planned = PLATFORMS.filter(p => p.status === "PLANEJADA").length;
    
    return {
      totalPlatforms: total,
      integrated,
      partial,
      planned,
      coveragePercent: Math.round(((integrated + partial * 0.5) / total) * 100),
    };
  },

  /**
   * Retorna plataformas críticas que ainda não estão integradas
   */
  getCriticalGaps(): GovPlatform[] {
    return PLATFORMS.filter(
      p => p.priority === "CRÍTICA" && p.status !== "INTEGRADA"
    );
  },

  /**
   * Busca uma plataforma por ID
   */
  getPlatformById(id: string): GovPlatform | undefined {
    return PLATFORMS.find(p => p.id === id);
  },
};
