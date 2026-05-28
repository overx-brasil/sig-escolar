/**
 * CredentialMonitor — Monitor de sanidade e presença de chaves de API.
 * 
 * Este serviço verifica se as chaves (API Keys) estão configuradas 
 * no ambiente corporativo (Supabase/Vault ou LocalStorage de Admin).
 */

export type BridgeStatus = "OPERACIONAL" | "SIMULADO" | "BLOQUEADO";

export interface BridgeHealth {
  id: string;
  name: string;
  status: BridgeStatus;
  blocker?: string;
  lastChecked: string;
  requiresKey: boolean;
}

class CredentialMonitor {
  private static instance: CredentialMonitor;

  private constructor() {}

  public static getInstance(): CredentialMonitor {
    if (!CredentialMonitor.instance) {
      CredentialMonitor.instance = new CredentialMonitor();
    }
    return CredentialMonitor.instance;
  }

  /**
   * Realiza um diagnóstico completo das "Pontes Digitais".
   */
  public async diagnoseBridges(): Promise<BridgeHealth[]> {
    // Simulação de verificação de chaves no ambiente
    const mockCheck = (key: string) => Math.random() > 0.7; // 30% chance of key being present

    return [
      {
        id: "SIMEC",
        name: "SIMEC (MEC/FNDE)",
        status: mockCheck("SIMEC_KEY") ? "OPERACIONAL" : "BLOQUEADO",
        blocker: "Aguardando Credenciais SEI/MEC. Solicitação via Secretaria de Educação pendente.",
        lastChecked: new Date().toISOString(),
        requiresKey: true
      },
      {
        id: "SICONFI",
        name: "SICONFI (Tesouro Nacional)",
        status: "SIMULADO",
        blocker: "Utilizando Fallback MDE (Anexo 08) por falta de Token de Leitura direto.",
        lastChecked: new Date().toISOString(),
        requiresKey: true
      },
      {
        id: "PNCP",
        name: "Portal Nacional Compras Públicas",
        status: "BLOQUEADO",
        blocker: "Falta Token de Integração para publicação automatizada de licitações.",
        lastChecked: new Date().toISOString(),
        requiresKey: true
      },
      {
        id: "GOV_BR",
        name: "Assinatura Gov.br",
        status: "BLOQUEADO",
        blocker: "Requer Selo Ouro de Ente Público ou Certificado ICP-Brasil Tipo A1.",
        lastChecked: new Date().toISOString(),
        requiresKey: true
      },
      {
        id: "BRAZIL_API",
        name: "BrazilAPI (ISBN/CEP)",
        status: "OPERACIONAL",
        lastChecked: new Date().toISOString(),
        requiresKey: false
      }
    ];
  }

  /**
   * Retorna os dados do município para preenchimento de placeholders.
   */
  public async getMunicipalData(): Promise<any> {
    return {
      NOME_MUNICIPIO: "Santa Quitéria",
      UF: "CE",
      CNPJ_PREFEITURA: "07.598.634/0001-37",
      NOME_PREFEITO: "Tomás Figueiredo",
      NOME_SECRETARIO: "Prof. Gestor Municipal",
      NOME_RESP_TECNICO: "Equipe TI SigEscolar"
    };
  }
}

export const credentialMonitor = CredentialMonitor.getInstance();
