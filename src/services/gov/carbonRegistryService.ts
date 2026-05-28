/**
 * Carbon Registry Service — SQ-CONECTA-ESG
 * 
 * Implementa o ciclo de vida de créditos de carbono conforme padrões internacionais:
 * - Verra (VCS) — Verified Carbon Standard
 * - Gold Standard — SDG-aligned
 * - Plan Vivo — Community & Land Use
 * 
 * Referências técnicas:
 * - https://offsetguide.org/what-are-carbon-crediting-programs/
 * - https://boomitra.com/a-guide-for-carbon-credit-buyers/
 * 
 * Três componentes fundamentais de um programa de crédito de carbono:
 * 1. Padrões de qualidade (elegibilidade, adicionalidade, baseline)
 * 2. Monitoramento, verificação e certificação (MRV)
 * 3. Registro e rastreamento (emissão, transferência, aposentadoria)
 */

export type CreditStatus = "GENERATED" | "PENDING_VERIFICATION" | "VERIFIED" | "RETIRED" | "CANCELLED";
export type BiomeType = "CAATINGA" | "CERRADO" | "MATA_ATLANTICA" | "COASTAL";
export type CreditStandard = "VCS" | "GOLD_STANDARD" | "PLAN_VIVO" | "SQ_MUNICIPAL";
export type ProjectType = "AFOLU" | "RENEWABLE_ENERGY" | "WASTE_MANAGEMENT" | "REFORESTATION";

export interface CarbonCredit {
  id: string;
  serialNumber: string;       // SQ-{year}-{type}-{seq}
  vintage: number;             // Safra (ano de geração)
  tonsCO2e: number;            // Volume em toneladas de CO2 equivalente
  status: CreditStatus;
  projectOrigin: string;       // e.g. "Cinturão Verde EMEF Santa Quitéria"
  projectType: ProjectType;
  biome: BiomeType;
  standard: CreditStandard;
  // Compliance & MRV
  methodology: string;         // e.g. "VM0015 - Avoided Deforestation"
  verifierEntity?: string;     // VVB (Validation & Verification Body)
  // Lifecycle dates
  createdAt: string;
  verifiedAt?: string;
  retiredAt?: string;
  retiredBy?: string;          // Entidade que aposentou o crédito
  retirementReason?: string;   // e.g. "Neutralização Frota Escolar 2026"
  // Co-benefits (Gold Standard / CCB)
  coBenefits?: string[];
}

export interface RegistryEvent {
  id: string;
  timestamp: string;
  action: "ISSUE" | "VERIFY" | "TRANSFER" | "RETIRE" | "CANCEL";
  creditSerialNumber: string;
  actor: string;
  details?: string;
}

// Gerador determinístico de IDs sem dependência externa
function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 9)}`;
}

const MOCK_CREDITS: CarbonCredit[] = [
  {
    id: generateId(),
    serialNumber: "SQ-2026-AFOLU-001",
    vintage: 2026,
    tonsCO2e: 12.5,
    status: "VERIFIED",
    projectOrigin: "Cinturão Verde EMEF Santa Quitéria",
    projectType: "AFOLU",
    biome: "CAATINGA",
    standard: "SQ_MUNICIPAL",
    methodology: "VM0015 — Avoided Unplanned Deforestation (CAATINGA)",
    verifierEntity: "Bureau Veritas (Simulado)",
    createdAt: "2026-01-10T10:00:00Z",
    verifiedAt: "2026-02-15T14:30:00Z",
    coBenefits: ["Biodiversidade Caatinga", "Educação Ambiental", "ODS 13 — Clima"],
  },
  {
    id: generateId(),
    serialNumber: "SQ-2025-AFOLU-092",
    vintage: 2025,
    tonsCO2e: 8.4,
    status: "RETIRED",
    projectOrigin: "Reserva Legal Unidade Central",
    projectType: "AFOLU",
    biome: "CAATINGA",
    standard: "SQ_MUNICIPAL",
    methodology: "VM0015 — Avoided Unplanned Deforestation (CAATINGA)",
    verifierEntity: "Bureau Veritas (Simulado)",
    createdAt: "2025-06-20T08:00:00Z",
    verifiedAt: "2025-08-12T11:00:00Z",
    retiredAt: "2025-12-01T16:45:00Z",
    retiredBy: "Secretaria de Educação — Santa Quitéria",
    retirementReason: "Neutralização CO2 — Frota Escolar 2025",
    coBenefits: ["ODS 4 — Educação", "ODS 15 — Vida Terrestre"],
  },
  {
    id: generateId(),
    serialNumber: "SQ-2026-REFL-002",
    vintage: 2026,
    tonsCO2e: 45.0,
    status: "GENERATED",
    projectOrigin: "Área de Preservação Permanente (APP) — Municipal",
    projectType: "REFORESTATION",
    biome: "CAATINGA",
    standard: "SQ_MUNICIPAL",
    methodology: "AR-AM0001 — Reforestation of degraded lands",
    createdAt: "2026-03-25T09:15:00Z",
    coBenefits: ["Recuperação do Solo", "Fixação de Carbono de Longo Prazo"],
  },
  {
    id: generateId(),
    serialNumber: "SQ-2026-PEND-003",
    vintage: 2026,
    tonsCO2e: 22.8,
    status: "PENDING_VERIFICATION",
    projectOrigin: "Hortas Comunitárias — 5 Escolas Rurais",
    projectType: "AFOLU",
    biome: "CAATINGA",
    standard: "GOLD_STANDARD",
    methodology: "GS-SOIL — Soil Carbon Enhancement",
    createdAt: "2026-02-14T07:30:00Z",
    coBenefits: ["Segurança Alimentar", "ODS 2 — Fome Zero", "ODS 12 — Consumo Responsável"],
  },
  {
    id: generateId(),
    serialNumber: "SQ-2026-ENER-004",
    vintage: 2026,
    tonsCO2e: 6.2,
    status: "VERIFIED",
    projectOrigin: "Painéis Fotovoltaicos — CMEI Central",
    projectType: "RENEWABLE_ENERGY",
    biome: "CAATINGA",
    standard: "VCS",
    methodology: "AMS-I.D — Grid-connected renewable electricity generation",
    verifierEntity: "SGS (Simulado)",
    createdAt: "2026-01-28T12:00:00Z",
    verifiedAt: "2026-03-10T09:45:00Z",
    coBenefits: ["Redução de Custos", "ODS 7 — Energia Limpa"],
  },
];

const MOCK_EVENTS: RegistryEvent[] = [
  { id: generateId(), timestamp: "2026-03-25T09:15:00Z", action: "ISSUE", creditSerialNumber: "SQ-2026-REFL-002", actor: "SICAR-API (Auto)", details: "Emissão automática baseada em georeferenciamento CAR" },
  { id: generateId(), timestamp: "2026-03-10T09:45:00Z", action: "VERIFY", creditSerialNumber: "SQ-2026-ENER-004", actor: "SGS (Simulado)", details: "Verificação ex-post aprovada" },
  { id: generateId(), timestamp: "2026-02-15T14:30:00Z", action: "VERIFY", creditSerialNumber: "SQ-2026-AFOLU-001", actor: "Bureau Veritas (Simulado)", details: "Auditoria de campo validada — Bioma Caatinga" },
  { id: generateId(), timestamp: "2025-12-01T16:45:00Z", action: "RETIRE", creditSerialNumber: "SQ-2025-AFOLU-092", actor: "Secretaria de Educação", details: "Neutralização Frota Escolar 2025 — 8.4 tCO2e aposentados" },
];

export const carbonRegistryService = {
  /**
   * Retorna todos os créditos no registro local
   */
  getCredits(): CarbonCredit[] {
    return MOCK_CREDITS;
  },

  /**
   * Retorna o histórico de eventos do registro (ledger)
   */
  getEvents(): RegistryEvent[] {
    return MOCK_EVENTS.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  /**
   * Calcula estatísticas consolidadas do portfólio
   */
  getPortfolioStats() {
    const credits = this.getCredits();
    const totalGenerated = credits.reduce((acc, c) => acc + c.tonsCO2e, 0);
    const totalVerified = credits.filter(c => c.status === "VERIFIED" || c.status === "RETIRED").reduce((acc, c) => acc + c.tonsCO2e, 0);
    const totalRetired = credits.filter(c => c.status === "RETIRED").reduce((acc, c) => acc + c.tonsCO2e, 0);
    const balanceAvailable = credits.filter(c => c.status === "VERIFIED").reduce((acc, c) => acc + c.tonsCO2e, 0);
    const pendingVerification = credits.filter(c => c.status === "PENDING_VERIFICATION" || c.status === "GENERATED").reduce((acc, c) => acc + c.tonsCO2e, 0);

    // Pricing based on Boomitra guide: Nature-based credits ~$10-30/tCO2e
    const pricePerTon_USD = 18.50; // Mid-range VCM price
    const exchangeRate = 5.10;     // BRL/USD

    return {
      totalGenerated: totalGenerated.toFixed(1),
      totalVerified: totalVerified.toFixed(1),
      totalRetired: totalRetired.toFixed(1),
      balanceAvailable: balanceAvailable.toFixed(1),
      pendingVerification: pendingVerification.toFixed(1),
      portfolioValueBRL: (balanceAvailable * pricePerTon_USD * exchangeRate).toFixed(2),
      portfolioValueUSD: (balanceAvailable * pricePerTon_USD).toFixed(2),
      totalCredits: credits.length,
      creditsByStatus: {
        generated: credits.filter(c => c.status === "GENERATED").length,
        pending: credits.filter(c => c.status === "PENDING_VERIFICATION").length,
        verified: credits.filter(c => c.status === "VERIFIED").length,
        retired: credits.filter(c => c.status === "RETIRED").length,
      },
    };
  },

  /**
   * Emitir novo crédito (mock — em produção via Supabase + SICAR API)
   */
  issueCredit(amount: number, origin: string, projectType: ProjectType = "AFOLU"): CarbonCredit {
    const year = new Date().getFullYear();
    const seq = Math.floor(Math.random() * 9000) + 1000;
    return {
      id: generateId(),
      serialNumber: `SQ-${year}-${projectType.substring(0, 4)}-${seq}`,
      vintage: year,
      tonsCO2e: amount,
      status: "GENERATED",
      projectOrigin: origin,
      projectType,
      biome: "CAATINGA",
      standard: "SQ_MUNICIPAL",
      methodology: "Pendente de definição metodológica",
      createdAt: new Date().toISOString(),
    };
  },

  /**
   * Solicitar verificação de um crédito
   */
  requestVerification(creditId: string): boolean {
    // Em produção: Cria workflow de auditoria com VVB externo
    console.log(`[REGISTRY] Verificação solicitada para crédito ${creditId}`);
    return true;
  },

  /**
   * Aposentar crédito (neutralizar emissões)
   */
  retireCredit(creditId: string, reason: string): boolean {
    // Em produção: Marca crédito no Supabase e gera certificado de aposentadoria
    console.log(`[REGISTRY] Crédito ${creditId} aposentado. Motivo: ${reason}`);
    return true;
  },

  /**
   * Retorna os padrões internacionais referenciados
   */
  getReferenceStandards() {
    return [
      {
        name: "Verra (VCS)",
        description: "Maior programa independente de carbono por volume de créditos",
        url: "https://verra.org",
        focus: "GHG reduction — Global",
      },
      {
        name: "Gold Standard",
        description: "Focado em ODS e benefícios comunitários locais",
        url: "https://goldstandard.org",
        focus: "SDGs + Co-benefits",
      },
      {
        name: "Plan Vivo",
        description: "Especializado em AFOLU com foco em comunidades rurais e smallholders",
        url: "https://planvivo.org",
        focus: "Agriculture, Forestry & Rural Livelihoods",
      },
      {
        name: "ACR (Ambitious Climate Results)",
        description: "Primeiro registro independente de GHG do mundo (1996)",
        url: "https://americancarbonregistry.org",
        focus: "Compliance + Voluntary Markets",
      },
    ];
  },
};
