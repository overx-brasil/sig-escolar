/**
 * ============================================================================
 * ⚠️ MÓDULO EXPERIMENTAL - Quip Network
 * ============================================================================
 * 
 * STATUS: EXPERIMENTAL / NÃO PRODUÇÃO
 * 
 * Conforme EAP SIGEscolar - Diagnóstico Técnico #3:
 * "A proposta de tokenizar créditos de carbono via blockchain proprietária 
 * (Quip Network) não tem respaldo na Lei 15.042/2024. O CRVE é um ativo 
 * registrado no Registro Central do governo federal — não em exchanges privadas."
 * 
 * USO:
 * - Este código foi movido para src/experimental/ por não ter base regulatória
 * - NÃO gera CRVEs válidos
 * - NÃO deve ser usado em licitações ou auditorias sérias
 * - Aguardar regulamentação do Registro Central SBCE (prevista dez/2026)
 * 
 * ALTERNATIVA RECOMENDADA:
 * - Usar PostgreSQL com controle de versão, timestamps e hash SHA-256
 * - Implementar trilha de auditoria via MRVProtocol.ts
 * 
 * DATA DA MIGRAÇÃO: 7 de abril de 2026
 */

// Re-exportar os serviços originais com aviso de experimental
export { CarbonTokenService } from "./QuipCoreServices";
export { QuipBillingService } from "./QuipBillingService";
export { OfflineSyncManager } from "./OfflineSyncManager";

// Aviso de experimental em runtime
console.warn(
  '[QUIP NETWORK] ⚠️ MÓDULO EXPERIMENTAL - NÃO USAR EM PRODUÇÃO. ' +
  'Tokenização de carbono não tem base na Lei 15.042/2024. ' +
  'Use MRVProtocol.ts para rastreabilidade de dados.'
);

// Disclaimer para UI
export const QUIP_NETWORK_DISCLAIMER = {
  title: "Funcionalidade Experimental",
  message: "Quip Network é um projeto de pesquisa (POC) e não gera créditos de carbono válidos (CRVE). " +
           "Para inventário GHG auditável, utilize o módulo Inventário GHG com protocolo MRV.",
  severity: "warning",
  regulatoryStatus: "Sem respaldo na Lei 15.042/2024 (SBCE)",
  recommendation: "Aguardar regulamentação do Registro Central SBCE (dez/2026)",
  alternativeModule: "/esg/inventario-ghg",
} as const;
