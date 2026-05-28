/**
 * ============================================================================
 * HOOK: useGovBrAssinatura
 * ============================================================================
 * Hook React para gerenciar fluxo de assinatura digital Gov.br
 * Integra OAuth 2.0 + PKCS#7 com estado local e callbacks
 */

import { useState, useCallback, useEffect } from 'react';
import {
  govBrAssinaturaService,
  GovBrTokenResponse,
  GovBrCertificadoResponse,
  GovBrUsuarioInfo,
  GovBrAssinaturaScope,
  GovBrNivelInsuficienteError,
  GovBrCPFInvalidoError,
} from '@/services/govbr/govBrAssinaturaService';

export type AssinaturaStatus = 
  | 'idle' 
  | 'redirecting' 
  | 'exchanging_token' 
  | 'fetching_cert' 
  | 'calculating_hash' 
  | 'signing' 
  | 'success' 
  | 'error' 
  | 'nivel_insuficiente' 
  | 'cpf_invalido';

interface UseGovBrAssinaturaOptions {
  scope?: GovBrAssinaturaScope;
  onSuccess?: (result: {
    assinaturaP7S: string;
    signatario: GovBrUsuarioInfo;
    certificate: GovBrCertificadoResponse;
  }) => void;
  onError?: (error: Error) => void;
  onNivelInsuficiente?: () => void;
  mockMode?: 'success' | 'nivel_insuficiente' | 'error' | 'cpf_invalido';
}

export function useGovBrAssinatura(options: UseGovBrAssinaturaOptions = {}) {
  const {
    scope = 'sign',
    onSuccess,
    onError,
    onNivelInsuficiente,
    mockMode,
  } = options;

  const [status, setStatus] = useState<AssinaturaStatus>('idle');
  const [error, setError] = useState<Error | null>(null);
  const [token, setToken] = useState<GovBrTokenResponse | null>(null);
  const [certificado, setCertificado] = useState<GovBrCertificadoResponse | null>(null);
  const [usuario, setUsuario] = useState<GovBrUsuarioInfo | null>(null);

  /**
   * Iniciar fluxo de assinatura
   */
  const iniciarAssinatura = useCallback(async (
    documentBuffer: ArrayBuffer,
    documentHash?: string
  ) => {
    try {
      setStatus('redirecting');
      setError(null);

      if (mockMode) {
        // Simulação para testes de UI
        const delay = (ms: number) => new Promise(res => setTimeout(res, ms));
        
        await delay(800);
        setStatus('exchanging_token');
        await delay(800);
        setStatus('fetching_cert');
        await delay(800);
        setStatus('calculating_hash');
        await delay(800);
        setStatus('signing');
        await delay(1000);

        if (mockMode === 'success') {
          const mockUser: GovBrUsuarioInfo = {
            nome: 'João da Silva (MOCK)',
            cpf: '12345678900',
            email: 'joao@example.com',
            nivel: 'ouro'
          };
          setUsuario(mockUser);
          setStatus('success');
          onSuccess?.({
            assinaturaP7S: 'MOCK_P7S_BASE64==',
            signatario: mockUser,
            certificate: {
              certificado: 'MOCK_PEM',
              tipo: 'govbr_avancada',
              proprietario: { nome: mockUser.nome, cpf: mockUser.cpf },
              validade: { inicio: new Date().toISOString(), fim: new Date().toISOString() }
            }
          });
        } else if (mockMode === 'nivel_insuficiente') {
          setStatus('nivel_insuficiente');
          onNivelInsuficiente?.();
        } else if (mockMode === 'cpf_invalido') {
          setStatus('cpf_invalido');
          setError(new Error('CPF cancelado ou inválido (MOCK)'));
        } else {
          setStatus('error');
          setError(new Error('Erro simulado de assinatura (MOCK)'));
        }
        return;
      }

      // Fluxo Real
      // 1. Gerar URL de autorização e redirecionar
      const authUrl = govBrAssinaturaService.generateAuthorizationUrl(scope);
      window.location.href = authUrl;
      
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Erro ao iniciar assinatura');
      setError(error);
      setStatus('error');
      onError?.(error);
    }
  }, [scope, onError, mockMode, onSuccess, onNivelInsuficiente]);

  /**
   * Completar fluxo após retorno do Gov.br (callback)
   */
  const completarAssinatura = useCallback(async (
    authorizationCode: string,
    documentBuffer: ArrayBuffer
  ) => {
    try {
      // 2. Trocar code por token
      setStatus('exchanging_token');
      const tokenResponse = await govBrAssinaturaService.exchangeCodeForToken(authorizationCode);
      setToken(tokenResponse);

      // 3. Obter certificado público
      setStatus('fetching_cert');
      const certificadoResponse = await govBrAssinaturaService.getCertificadoPublico(tokenResponse.access_token);
      setCertificado(certificadoResponse);

      // 4. Obter informações do usuário
      const usuarioInfo = await govBrAssinaturaService.getUsuarioInfo(tokenResponse.access_token);
      setUsuario(usuarioInfo);

      // 5. Verificar nível da conta
      const nivelCheck = govBrAssinaturaService.verificarNivelConta(usuarioInfo.nivel);
      if (!nivelCheck.podeAssinar) {
        setStatus('nivel_insuficiente');
        onNivelInsuficiente?.();
        return;
      }

      // 6. Calcular hash do documento
      setStatus('calculating_hash');
      const hash = await govBrAssinaturaService.calcularSHA256(documentBuffer);

      // 7. Assinar hash
      setStatus('signing');
      const assinaturaResponse = await govBrAssinaturaService.assinarHash(
        tokenResponse.access_token,
        hash
      );

      setStatus('success');

      // Callback de sucesso
      onSuccess?.({
        assinaturaP7S: assinaturaResponse.assinatura,
        signatario: usuarioInfo,
        certificate: certificadoResponse,
      });

    } catch (err) {
      // Tratamento de erros específicos
      if (err instanceof GovBrNivelInsuficienteError) {
        setStatus('nivel_insuficiente');
        onNivelInsuficiente?.();
      } else if (err instanceof GovBrCPFInvalidoError) {
        setStatus('cpf_invalido');
      }

      const error = err instanceof Error ? err : new Error('Erro ao completar assinatura');
      setError(error);
      setStatus('error');
      onError?.(error);
    }
  }, [onSuccess, onError, onNivelInsuficiente]);

  /**
   * Verificar se há código de autorização na URL (callback)
   */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const errorParam = params.get('error');

    if (errorParam) {
      setError(new Error(`Erro Gov.br: ${errorParam}`));
      setStatus('error');
      return;
    }

    if (code && status === 'idle') {
      // Código presente - completar fluxo
      // Nota: documentBuffer deve ser passado externamente
      // completarAssinatura(code, documentBuffer);
    }
  }, [status]);

  /**
   * Limpar estado
   */
  const reset = useCallback(() => {
    setStatus('idle');
    setError(null);
    setToken(null);
    setCertificado(null);
    setUsuario(null);
  }, []);

  return {
    // Estado
    status,
    error,
    token,
    certificado,
    usuario,
    isLoading: ['redirecting', 'exchanging_token', 'fetching_cert', 'calculating_hash', 'signing'].includes(status),
    isSuccess: status === 'success',
    isError: status === 'error',
    isNivelInsuficiente: status === 'nivel_insuficiente',
    isCPFInvalido: status === 'cpf_invalido',

    // Ações
    iniciarAssinatura,
    completarAssinatura,
    reset,
  };
}

export type { AssinaturaStatus, UseGovBrAssinaturaOptions };
