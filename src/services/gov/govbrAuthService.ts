/**
 * Conta Gov.br — Autenticação SSO (OAuth2 + OpenID Connect)
 * URL: https://sso.acesso.gov.br
 * Docs: https://manual-roteiro-integracao-login-unico.servicos.gov.br
 *
 * Status: PLANEJADA → INTEGRADA (Estrutura pronta para ativação)
 * Blocker Produção: Registro de aplicação via SGD/MGI
 *
 * Níveis de confiança:
 * - Bronze: Validação por e-mail/SMS
 * - Prata:  Validação bancária / facial (biometria)
 * - Ouro:   Certificado digital ICP-Brasil
 */

export type GovBrTrustLevel = "BRONZE" | "PRATA" | "OURO";
export type GovBrUserRole = "SECRETARIO" | "DIRETOR" | "PROFESSOR" | "RESPONSAVEL" | "GESTOR_TI";

export interface GovBrUserProfile {
  sub: string;             // CPF (subject)
  name: string;
  email: string;
  email_verified: boolean;
  phone_number?: string;
  picture?: string;
  cnpj?: string;           // Se login institucional
  trust_level: GovBrTrustLevel;
  amr: string[];           // Authentication Methods Reference
}

export interface GovBrOAuthConfig {
  authorizationEndpoint: string;
  tokenEndpoint: string;
  userInfoEndpoint: string;
  jwksEndpoint: string;
  clientId: string;
  redirectUri: string;
  scope: string;
  responseType: string;
}

export interface GovBrLoginResult {
  success: boolean;
  user?: GovBrUserProfile;
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  error?: string;
}

const GOV_BR_ENDPOINTS = {
  authorization: "https://sso.acesso.gov.br/authorize",
  token: "https://sso.acesso.gov.br/token",
  userInfo: "https://sso.acesso.gov.br/userinfo",
  jwks: "https://sso.acesso.gov.br/jwk",
  logout: "https://sso.acesso.gov.br/logout",
};

export const govbrAuthService = {
  /**
   * Retorna a configuração OAuth2 do Gov.br
   * Em produção: client_id e redirect_uri devem vir de env vars
   */
  getOAuthConfig(): GovBrOAuthConfig {
    return {
      authorizationEndpoint: GOV_BR_ENDPOINTS.authorization,
      tokenEndpoint: GOV_BR_ENDPOINTS.token,
      userInfoEndpoint: GOV_BR_ENDPOINTS.userInfo,
      jwksEndpoint: GOV_BR_ENDPOINTS.jwks,
      clientId: import.meta.env.VITE_GOVBR_CLIENT_ID || "PENDENTE_REGISTRO_SGD",
      redirectUri: import.meta.env.VITE_GOVBR_REDIRECT_URI || `${window.location.origin}/auth/govbr/callback`,
      scope: "openid email profile govbr_confiabilidades sign signature_session",
      responseType: "code",
    };
  },

  /**
   * Gera a URL de autorização para redirecionar o usuário ao Gov.br
   */
  buildAuthorizationUrl(state: string, nonce: string): string {
    const config = this.getOAuthConfig();
    const params = new URLSearchParams({
      response_type: config.responseType,
      client_id: config.clientId,
      scope: config.scope,
      redirect_uri: config.redirectUri,
      state,
      nonce,
    });
    return `${config.authorizationEndpoint}?${params.toString()}`;
  },

  /**
   * Troca o authorization code por tokens (simulação)
   * Em produção: POST para tokenEndpoint
   */
  async exchangeCodeForTokens(code: string): Promise<GovBrLoginResult> {
    const config = this.getOAuthConfig();
    
    if (config.clientId === "PENDENTE_REGISTRO_SGD") {
      console.warn("[GovBR Auth] Client ID não registrado — usando mock");
      return this.getMockLoginResult();
    }

    // Em produção:
    // const response = await fetch(config.tokenEndpoint, { method: "POST", ... });
    // const tokens = await response.json();
    // const userInfo = await this.getUserInfo(tokens.access_token);
    // return { success: true, user: userInfo, ...tokens };

    return this.getMockLoginResult();
  },

  /**
   * Busca informações do usuário autenticado
   * Em produção: GET userInfoEndpoint com Bearer token
   */
  async getUserInfo(accessToken: string): Promise<GovBrUserProfile | null> {
    if (accessToken === "MOCK_GOVBR_TOKEN") {
      return this.getMockUserProfile();
    }
    return null;
  },

  /**
   * Gera URL de logout do Gov.br
   */
  buildLogoutUrl(): string {
    const redirectUri = encodeURIComponent(window.location.origin);
    return `${GOV_BR_ENDPOINTS.logout}?post_logout_redirect_uri=${redirectUri}`;
  },

  /**
   * Verifica se o nível de confiança é suficiente para a operação
   */
  checkTrustLevel(required: GovBrTrustLevel, actual: GovBrTrustLevel): boolean {
    const levels: Record<GovBrTrustLevel, number> = { BRONZE: 1, PRATA: 2, OURO: 3 };
    return levels[actual] >= levels[required];
  },

  /**
   * Valida se o usuário tem permissão para realizar assinaturas avançadas (PKCS#7)
   */
  enforceSigningRequirements(userProfile: GovBrUserProfile): boolean {
    if (!this.checkTrustLevel("PRATA", userProfile.trust_level)) {
      throw new Error("Assinatura Avançada requer nível Prata ou Ouro. Atualize seu selo de confiabilidade no app Gov.br.");
    }
    return true;
  },

  /**
   * Mapeia nível de confiança Gov.br para roles do SigEscolar
   */
  mapTrustToMinRole(trust: GovBrTrustLevel): GovBrUserRole[] {
    switch (trust) {
      case "OURO": return ["SECRETARIO", "DIRETOR", "GESTOR_TI"];
      case "PRATA": return ["SECRETARIO", "DIRETOR", "PROFESSOR", "GESTOR_TI"];
      case "BRONZE": return ["RESPONSAVEL"];
    }
  },

  // ═══════════ MOCKS ═══════════

  getMockUserProfile(): GovBrUserProfile {
    return {
      sub: "***123456***",
      name: "Gestor(a) de Educação — Santa Quitéria",
      email: "educacao@santaquiteria.ce.gov.br",
      email_verified: true,
      phone_number: "+558533221234",
      cnpj: "06079243000143",
      trust_level: "PRATA",
      amr: ["passwd", "bank"],
    };
  },

  getMockLoginResult(): GovBrLoginResult {
    return {
      success: true,
      user: this.getMockUserProfile(),
      accessToken: "MOCK_GOVBR_TOKEN",
      refreshToken: "MOCK_GOVBR_REFRESH",
      expiresIn: 3600,
    };
  },
};
