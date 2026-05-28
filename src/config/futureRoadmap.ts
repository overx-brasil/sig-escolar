/**
 * Future Roadmap SigEscolar v2.0 — 2026-2030
 * Focus: Quantum Supremacy, PQC Hardening, and Sovereign Infrastructure.
 * Reference: TQI (The Quantum Insider) Predictions 2026.
 */

export interface RoadmapItem {
  year: string;
  quarter: string;
  title: string;
  description: string;
  status: "completed" | "in-progress" | "planned" | "vision";
  tags: string[];
}

export const futureRoadmap: RoadmapItem[] = [
  {
    year: "2026",
    quarter: "Q1",
    title: "Global Market Pulse (Perigon)",
    description: "Integração ativa via agregação de notícias (Perigon) para capturar em tempo real o Sentimento do Mercado Educacional, M&A em EdTechs e mudanças regulatórias do MEC/FNDE.",
    status: "in-progress",
    tags: ["NEWS", "INTEL"],
  },
  {
    year: "2026",
    quarter: "Q2",
    title: "Advanced Data Utility (ApyHub)",
    description: "Implementação de serviços ApyHub para conversão de formatos, validação de metadados e sanitização de PII (Lei de Proteção de Dados - LGPD) no fluxo documental nativo.",
    status: "in-progress",
    tags: ["UTILITY", "PII"],
  },
  {
    year: "2026",
    quarter: "Q3",
    title: "AI Visual Reporting (Gamma API)",
    description: "Infraestrutura conectada à Gamma.app. Exportação automatizada de dados operacionais e relatórios do SIGC para apresentações interativas de alto impacto.",
    status: "completed",
    tags: ["AI", "REPORTING"],
  },
  {
    year: "2026",
    quarter: "Q4",
    title: "PQC Migration Wrecking Ball",
    description: "Migração total da base de dados para criptografia em grade (Lattice-based) conforme padrões FIPS 203/204, prevenindo ataques 'harvest now, decrypt later'.",
    status: "planned",
    tags: ["SECURITY", "PQC"],
  },
  {
    year: "2027",
    quarter: "H1",
    title: "Distributed Quantum Computing",
    description: "Conexão do SigEscolar a redes de computação quântica distribuída via Quip Network Mainnet para processamento massivo de matrículas em tempo real.",
    status: "vision",
    tags: ["NETWORK", "QUIP"],
  },
  {
    year: "2027",
    quarter: "H2",
    title: "Analog QPU Integration",
    description: "Adoção de QPUs analógicas em data centers educacionais para aceleração de IA nativa (Edu Agent) com eficiência energética 100x superior a GPUs tradicionais.",
    status: "vision",
    tags: ["IA", "SUSTAINABILITY"],
  },
  {
    year: "2028-2030",
    quarter: "∞",
    title: "Fault-Tolerant Educational Infrastructure",
    description: "Sistemas educacionais resilientes a erros, operando em hardware quântico de larga escala com correção de erros nativa (QEC).",
    status: "vision",
    tags: ["FUTURE", "QEC"],
  },
];
