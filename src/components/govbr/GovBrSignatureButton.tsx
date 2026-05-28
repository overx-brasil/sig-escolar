/**
 * ============================================================================
 * COMPONENTE: GovBrSignatureButton
 * ============================================================================
 * Botão de assinatura digital Gov.br com feedback visual completo
 * Suporta assinatura de laudos, contratos e documentos SIGESCOLAR
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useGovBrAssinatura } from '@/hooks/useGovBrAssinatura';
import { GovBrConfig, govBrAssinaturaService } from '@/services/govbr/govBrAssinaturaService';
import {
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Shield,
  ShieldAlert,
  ExternalLink,
  Fingerprint,
  CheckCheck } from 'lucide-react';

interface GovBrSignatureButtonProps {
  // Configuração Gov.br
  govBrConfig: GovBrConfig;
  
  // Documento a ser assinado
  documentId: string;
  documentBuffer: ArrayBuffer;
  documentName: string;
  
  // Callbacks
  onSuccess?: (assinaturaP7S: string) => void;
  onError?: (error: Error) => void;
  
  // UI
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
  disabled?: boolean;
  
  // Testing
  mockMode?: 'success' | 'nivel_insuficiente' | 'error' | 'cpf_invalido';
}

export function GovBrSignatureButton({
  govBrConfig,
  documentId,
  documentBuffer,
  documentName,
  onSuccess,
  onError,
  variant = 'default',
  size = 'default',
  className = '',
  disabled = false,
  mockMode,
}: GovBrSignatureButtonProps) {
  const [showStatusDialog, setShowStatusDialog] = useState(false);

  // Configurar serviço
  govBrAssinaturaService.configureGovBrAssinatura(govBrConfig);

  // Hook de assinatura
  const {
    status,
    error,
    usuario,
    isLoading,
    isSuccess,
    isError,
    isNivelInsuficiente,
    isCPFInvalido,
    iniciarAssinatura,
    reset,
  } = useGovBrAssinatura({
    scope: 'sign',
    mockMode,
    onSuccess: (result) => {
      onSuccess?.(result.assinaturaP7S);
    },
    onError: (err) => {
      onError?.(err);
    },
    onNivelInsuficiente: () => {
      setShowStatusDialog(true);
    },
  });

  const handleSign = async () => {
    try {
      await iniciarAssinatura(documentBuffer);
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error('Erro ao iniciar assinatura'));
    }
  };

  // Renderização baseada no status
  const getStatusIcon = () => {
    switch (status) {
      case 'signing':
      case 'exchanging_token':
      case 'fetching_cert':
      case 'calculating_hash':
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case 'success':
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
      case 'error':
        return <AlertTriangle className="h-4 w-4 text-rose-500" />;
      default:
        return <Fingerprint className="h-4 w-4" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'redirecting':
        return 'Redirecionando...';
      case 'exchanging_token':
        return 'Obtendo token...';
      case 'fetching_cert':
        return 'Carregando certificado...';
      case 'calculating_hash':
        return 'Calculando hash...';
      case 'signing':
        return 'Assinando documento...';
      case 'success':
        return 'Assinado com sucesso!';
      case 'error':
        return 'Erro na assinatura';
      case 'nivel_insuficiente':
        return 'Nível insuficiente';
      default:
        return 'Assinar com Gov.br';
    }
  };

  return (
    <>
      {/* Botão Principal */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={variant}
              size={size}
              className={`gap-2 ${className}`}
              onClick={handleSign}
              disabled={disabled || isLoading}
            >
              {getStatusIcon()}
              {getStatusText()}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p className="text-xs">Assinatura digital avançada Gov.br</p>
            <p className="text-[10px] text-muted-foreground">Prata ou Ouro necessário</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {/* Dialog de Status */}
      <Dialog open={showStatusDialog || isError || isNivelInsuficiente} onOpenChange={setShowStatusDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {isNivelInsuficiente ? (
                <>
                  <ShieldAlert className="h-5 w-5 text-amber-500" />
                  Nível de Conta Insuficiente
                </>
              ) : isError ? (
                <>
                  <AlertTriangle className="h-5 w-5 text-rose-500" />
                  Erro na Assinatura
                </>
              ) : isSuccess ? (
                <>
                  <CheckCheck className="h-5 w-5 text-emerald-500" />
                  Assinatura Concluída
                </>
              ) : null}
            </DialogTitle>
            <DialogDescription>
              {isNivelInsuficiente && (
                <div className="space-y-3 mt-4">
                  <p className="text-sm text-muted-foreground">
                    Sua conta Gov.br está no nível <strong>Bronze</strong>.
                    Para assinatura digital, é necessário nível <strong>Prata</strong> ou <strong>Ouro</strong>.
                  </p>
                  <div className="flex items-center gap-2 p-3 bg-amber-50 rounded-lg border border-amber-200">
                    <Shield className="h-4 w-4 text-amber-600" />
                    <span className="text-xs text-amber-800">
                      Upgrade necessário para assinatura avançada
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    onClick={() => {
                      window.open('https://confiabilidades.acesso.gov.br/', '_blank');
                    }}
                  >
                    <ExternalLink className="h-4 w-4" />
                    Fazer upgrade da conta Gov.br
                  </Button>
                </div>
              )}

              {isError && error && (
                <div className="space-y-3 mt-4">
                  <p className="text-sm text-muted-foreground">{error.message}</p>
                  {isCPFInvalido && (
                    <div className="flex items-center gap-2 p-3 bg-rose-50 rounded-lg border border-rose-200">
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                      <span className="text-xs text-rose-800">
                        CPF cancelado, nulo ou titular falecido
                      </span>
                    </div>
                  )}
                </div>
              )}

              {isSuccess && usuario && (
                <div className="space-y-3 mt-4">
                  <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span className="text-xs text-emerald-800">
                      Documento assinado com sucesso!
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p><strong>Signatário:</strong> {usuario.nome}</p>
                    <p><strong>CPF:</strong> {usuario.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')}</p>
                    <p><strong>Nível:</strong> {usuario.nivel.toUpperCase()}</p>
                  </div>
                </div>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-2 justify-end">
            {(isError || isNivelInsuficiente) && (
              <Button variant="outline" onClick={reset}>
                Tentar novamente
              </Button>
            )}
            {isSuccess && (
              <Button onClick={() => setShowStatusDialog(false)}>
                Fechar
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default GovBrSignatureButton;
