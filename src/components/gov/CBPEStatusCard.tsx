/**
 * ============================================================================
 * COMPONENTE: CBPE Status Card - Monitoramento do Cadastro de Programas e Entidades
 * ============================================================================
 * Monitora o status "Master" do CBPE. Se o CBPE estiver bloqueado, 
 * TODOS os programas federais ficam inaptos a receber recursos.
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cbpeService, CBPEInfo, CBPEStatus } from '@/services/gov/cbpeService';
import { 
  ShieldCheck, 
  ShieldAlert, 
  AlertTriangle, 
  Loader2, 
  ExternalLink,
  FileWarning
} from 'lucide-react';

interface CBPEStatusCardProps {
  cnpj_municipio: string;
  onStatusChange?: (status: CBPEStatus) => void;
}

export function CBPEStatusCard({ cnpj_municipio, onStatusChange }: CBPEStatusCardProps) {
  const [info, setInfo] = useState<CBPEInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [recomendacoes, setRecomendacoes] = useState<string[]>([]);

  useEffect(() => {
    async function fetchStatus() {
      try {
        const data = await cbpeService.verificarStatusCBPE(cnpj_municipio);
        setInfo(data);
        setRecomendacoes(cbpeService.gerarRecomendacoesCBPE(data));
        onStatusChange?.(data.status);
      } catch (error) {
        console.error('Erro ao verificar CBPE:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchStatus();
  }, [cnpj_municipio, onStatusChange]);

  if (loading) {
    return (
      <Card className="border-slate-200">
        <CardContent className="flex items-center justify-center h-32">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ml-2 text-sm text-muted-foreground">Verificando CBPE...</span>
        </CardContent>
      </Card>
    );
  }

  if (!info) return null;

  const isHabilitado = info.status === 'HABILITADO';
  const statusConfig = {
    HABILITADO: { color: 'bg-emerald-100 text-emerald-800', icon: ShieldCheck, label: 'HABILITADO' },
    PENDENTE: { color: 'bg-amber-100 text-amber-800', icon: AlertTriangle, label: 'PENDENTE' },
    INABILITADO: { color: 'bg-rose-100 text-rose-800', icon: ShieldAlert, label: 'INABILITADO' },
    AGUARDANDO_ANALISE: { color: 'bg-blue-100 text-blue-800', icon: Loader2, label: 'EM ANÁLISE' },
    NÃO_CADASTRADO: { color: 'bg-slate-100 text-slate-800', icon: FileWarning, label: 'NÃO CADASTRADO' },
  };

  const config = statusConfig[info.status];
  const Icon = config.icon;

  return (
    <Card className={`border-2 ${isHabilitado ? 'border-emerald-200 bg-emerald-50/30' : 'border-rose-200 bg-rose-50/30'}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Status CBPE (Cadastro de Programas e Entidades)
          </CardTitle>
          <Badge className={config.color}>
            <Icon className="h-3 w-3 mr-1" />
            {config.label}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          O CBPE é o pré-requisito obrigatório para receber repasses do FNDE (PDDE, PNAE, etc.)
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isHabilitado && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Atenção: Repasses Bloqueados!</AlertTitle>
            <AlertDescription>
              {info.motivos_bloqueio.length > 0 ? (
                <ul className="list-disc pl-4 mt-1 space-y-1">
                  {info.motivos_bloqueio.map((motivo, idx) => (
                    <li key={idx} className="text-xs">
                      {motivo.replace(/_/g, ' ')}
                    </li>
                  ))}
                </ul>
              ) : (
                'Há pendências impedindo o recebimento de recursos federais.'
              )}
            </AlertDescription>
          </Alert>
        )}

        {recomendacoes.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-bold flex items-center gap-2">
              <FileWarning className="h-4 w-4" />
              Ações Recomendadas
            </h4>
            <ul className="space-y-2">
              {recomendacoes.map((rec, idx) => (
                <li key={idx} className="text-xs flex items-start gap-2 text-muted-foreground">
                  <span className="bg-primary/10 text-primary rounded-full h-4 w-4 flex items-center justify-center shrink-0 text-[10px] font-bold mt-0.5">
                    {idx + 1}
                  </span>
                  {rec}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" className="flex-1 text-xs" asChild>
            <a href="https://www.gov.br/fnde/pt-br/assuntos/sistemas" target="_blank" rel="noopener noreferrer">
              Acessar Portal FNDE
              <ExternalLink className="h-3 w-3 ml-2" />
            </a>
          </Button>
          {isHabilitado && (
            <Button variant="ghost" size="sm" className="flex-1 text-xs" asChild>
              <a href="https://www.gov.br/fnde/pt-br/assuntos/sistemas/habilita-cbpe" target="_blank" rel="noopener noreferrer">
                Renovar Habilitação
                <ExternalLink className="h-3 w-3 ml-2" />
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default CBPEStatusCard;
