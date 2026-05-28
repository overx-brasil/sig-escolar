/**
 * Gamma API Service — SigEscolar v2.0
 * Integration for AI-powered presentation and document generation.
 */

export interface GammaGenerationRequest {
  inputText: string;
  sourceText?: string;
  textMode: "generate" | "rewrite" | "transform";
  format: "presentation" | "document" | "webpage";
  numCards?: number;
  exportAs?: "pdf" | "pptx";
}

export interface GammaGenerationResponse {
  generationId: string;
  status: "pending" | "completed" | "failed";
  gammaUrl?: string;
  exportUrl?: string;
}

export const gammaApiService = {
  /**
   * Generates a presentation based on school data or pedagogical topics.
   * TODO: Implementar integração real com API do Gamma.app
   * @see https://gamma.app/docs/api
   */
  generatePresentation: async (prompt: string, numCards: number = 8): Promise<GammaGenerationResponse> => {
    // Integração real com Gamma.app pendente — requer API key e configuração
    throw new Error("Integração Gamma AI em configuração. Contate o administrador.");
  }
};
