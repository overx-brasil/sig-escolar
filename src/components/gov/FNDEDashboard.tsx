/**
 * ============================================================================
 * COMPONENTE: Dashboard FNDE - Monitoramento de Programas Federais
 * ============================================================================
 * Monitora TODOS os programas federais disponíveis para redes municipais
 * Alerta sobre condicionalidades em risco de perda de recursos
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fndeService, FNDEProgramaConfig, FNDEAlertaPrograma } from '@/services/gov/fndeService';
import { CBPEStatusCard } from './CBPEStatusCard';
import { gerarRelatorioRiscoFederal } from '@/lib/federalFundsReport';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  TrendingUp,
  DollarSign,
  FileWarning,
  Eye,
  ExternalLink,
  Bell,
  Shield,
  AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { MetricKPICard } from '@/components/dashboard/MetricKPICard';

interface FNDEDashboardProps {
  municipio_ibge?: string;
}

export function FNDEDashboard({ municipio_ibge }: FNDEDashboardProps) {
  const { profile } = useAuth();
  const [selectedPrograma, setSelectedPrograma] = useState<FNDEProgramaConfig | null>(null);

  // Buscar programas federais
  const { data: programas, isLoading: loadingProgramas } = useQuery({
    queryKey: ['fnde-programas', municipio_ibge || profile?.municipio_ibge],
    queryFn: () => fndeService.monitorarProgramasFederais(
      municipio_ibge || profile?.municipio_ibge || '0000000'
    ),
  });

  // Gerar alertas
  const alertas = programas ? fndeService.gerarAlertasProgramas(programas) : [];

  // Calcular métricas
  const totalProgramas = programas?.length || 0;
  const programasEmRisco = programas?.filter(p => p.risco_perda === 'ALTO' || p.risco_perda === 'CRITICO').length || 0;
  const condicionalidadesPendentes = programas?.reduce(
    (acc, p) => acc + p.condicionalidades.filter(c => c.status === 'PENDENTE' || c.status === 'ATRASADA').length,
    0
  ) || 0;
  const valorTotalDisponivel = programas?.reduce((acc, p) => acc + p.valor_disponivel, 0) || 0;

  if (loadingProgramas) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-2">
          <Clock className="h-8 w-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Carregando programas federais...</p>
        </div>
      </div>
    );
  }

  // Gerar relatório de risco financeiro
  const relatorioRisco = programas ? gerarRelatorioRiscoFederal(programas, 'Município') : null;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <DollarSign className="h-6 w-6 text-blue-600" />
              <h2 className="text-2xl font-bold text-blue-900">
                Monitoramento de Programas Federais
              </h2>
            </div>
            <p className="text-sm text-blue-700">
              Acompanhe todos os programas FNDE e evite perda de recursos por condicionalidades
            </p>
          </div>
          <Badge variant="outline" className="bg-blue-100 border-blue-300 text-blue-800">
            {totalProgramas} Programas Ativos
          </Badge>
        </div>
      </div>

      {/* CBPE Status - O "Interruptor Mestre" */}
      <CBPEStatusCard
        cnpj_municipio="06079243000143"
        onStatusChange={(status) => {
          console.log('Status CBPE alterado:', status);
        }}
      />

      {/* Alerta de Risco Financeiro (Se houver) */}
      {relatorioRisco && relatorioRisco.resumo.total_em_risco > 0 && (
        <Alert className="border-rose-200 bg-rose-50">
          <AlertTriangle className="h-4 w-4 text-rose-600" />
          <AlertTitle className="text-rose-900">
            ⚠️ R$ {relatorioRisco.resumo.total_em_risco.toLocaleString('pt-BR')} em Risco de Bloqueio
          </AlertTitle>
          <AlertDescription className="text-rose-800 text-sm">
            {relatorioRisco.recomendacao_executiva}
          </AlertDescription>
        </Alert>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricKPICard
          label="Programas Ativos"
          value={totalProgramas.toString()}
          icon={Shield}
          trend={{ value: 0, isPositive: true }}
          color="blue"
        />
        <MetricKPICard
          label="Em Risco"
          value={programasEmRisco.toString()}
          icon={AlertTriangle}
          trend={{ value: programasEmRisco, isPositive: false }}
          color="amber"
        />
        <MetricKPICard
          label="Condicionalidades Pendentes"
          value={condicionalidadesPendentes.toString()}
          icon={Clock}
          trend={{ value: condicionalidadesPendentes, isPositive: false }}
          color="rose"
        />
        <MetricKPICard
          label="Valor Disponível"
          value={`R$ ${(valorTotalDisponivel / 1000000).toFixed(1)}M`}
          icon={TrendingUp}
          trend={{ value: 12, isPositive: true }}
          color="emerald"
        />
      </div>

      {/* Alertas Urgentes */}
      {alertas.filter(a => a.severidade === 'URGENTE').length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Bell className="h-5 w-5 text-rose-600" />
            Alertas Urgentes
          </h3>
          {alertas.filter(a => a.severidade === 'URGENTE').map(alerta => (
            <Alert key={alerta.id} variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{alerta.mensagem}</AlertTitle>
              <AlertDescription>
                {alerta.acao_recomendada}
                <br />
                <span className="text-xs">
                  Prazo: {alerta.data_limite.toLocaleDateString('pt-BR')} ·
                  Valor em risco: R$ {alerta.valor_impacto.toLocaleString('pt-BR')}
                </span>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* Tabs: Programas / Alertas / Detalhe */}
      <Tabs defaultValue="programas" className="w-full">
        <TabsList className="grid grid-cols-3 gap-2 bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="programas">Programas</TabsTrigger>
          <TabsTrigger value="alertas">Alertas ({alertas.length})</TabsTrigger>
          <TabsTrigger value="detalhe">Detalhes</TabsTrigger>
        </TabsList>

        <TabsContent value="programas" className="mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {programas?.map(programa => (
              <ProgramaCard
                key={programa.id}
                programa={programa}
                onClick={() => setSelectedPrograma(programa)}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="alertas" className="mt-6">
          <div className="space-y-4">
            {alertas.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-4" />
                <p className="text-lg font-semibold">Nenhum alerta ativo</p>
                <p className="text-sm text-muted-foreground">Todas as condicionalidades estão em dia!</p>
              </div>
            ) : (
              alertas.map(alerta => (
                <AlertaCard key={alerta.id} alerta={alerta} />
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="detalhe" className="mt-6">
          {selectedPrograma ? (
            <ProgramaDetalhe programa={selectedPrograma} />
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Eye className="h-12 w-12 mx-auto mb-4" />
              <p>Selecione um programa para ver detalhes</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Card de Programa
function ProgramaCard({
  programa,
  onClick
}: {
  programa: FNDEProgramaConfig;
  onClick: () => void;
}) {
  const riscoConfig = {
    BAIXO: { color: 'bg-emerald-100 text-emerald-800', icon: CheckCircle2 },
    MEDIO: { color: 'bg-amber-100 text-amber-800', icon: AlertCircle },
    ALTO: { color: 'bg-orange-100 text-orange-800', icon: AlertTriangle },
    CRITICO: { color: 'bg-rose-100 text-rose-800', icon: XCircle },
  };

  const risco = riscoConfig[programa.risco_perda];
  const RiscoIcon = risco.icon;

  const progressoCondicionalidades = (programa.condicionalidades_cumpridas / programa.total_condicionalidades) * 100;

  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={onClick}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <Badge variant="outline" className="text-xs">
              {programa.codigo_programa}
            </Badge>
            <CardTitle className="text-base font-bold">{programa.nome}</CardTitle>
          </div>
          <Badge className={risco.color}>
            <RiscoIcon className="h-3 w-3 mr-1" />
            {programa.risco_perda}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-muted-foreground">Condicionalidades</span>
            <span className="font-semibold">
              {programa.condicionalidades_cumpridas}/{programa.total_condicionalidades}
            </span>
          </div>
          <Progress value={progressoCondicionalidades} className="h-2" />
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Valor Disponível</span>
          <span className="font-bold text-emerald-600">
            R$ {programa.valor_disponivel.toLocaleString('pt-BR')}
          </span>
        </div>
        <Button variant="outline" size="sm" className="w-full">
          Ver Detalhes
          <ExternalLink className="h-3 w-3 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );
}

// Card de Alerta
function AlertaCard({ alerta }: { alerta: FNDEAlertaPrograma }) {
  const severidadeConfig = {
    INFO: { color: 'bg-blue-50 border-blue-200', icon: AlertCircle, iconColor: 'text-blue-600' },
    ALERTA: { color: 'bg-amber-50 border-amber-200', icon: AlertTriangle, iconColor: 'text-amber-600' },
    CRITICO: { color: 'bg-orange-50 border-orange-200', icon: XCircle, iconColor: 'text-orange-600' },
    URGENTE: { color: 'bg-rose-50 border-rose-200', icon: AlertCircle, iconColor: 'text-rose-600' },
  };

  const config = severidadeConfig[alerta.severidade];
  const Icon = config.icon;

  return (
    <div className={`p-4 rounded-xl border ${config.color}`}>
      <div className="flex items-start gap-3">
        <Icon className={`h-5 w-5 ${config.iconColor} mt-0.5`} />
        <div className="flex-1 space-y-2">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-sm">{alerta.mensagem}</p>
            <Badge variant="outline" className="text-xs">
              {alerta.severidade}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">{alerta.acao_recomendada}</p>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Prazo: {alerta.data_limite.toLocaleDateString('pt-BR')}
            </span>
            <span className="flex items-center gap-1">
              <DollarSign className="h-3 w-3" />
              R$ {alerta.valor_impacto.toLocaleString('pt-BR')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Detalhe do Programa
function ProgramaDetalhe({ programa }: { programa: FNDEProgramaConfig }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{programa.nome}</CardTitle>
        <p className="text-sm text-muted-foreground">{programa.descricao}</p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Informações Gerais */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50">
            <p className="text-xs text-muted-foreground">Status</p>
            <p className="text-lg font-bold">{programa.status}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50">
            <p className="text-xs text-muted-foreground">Valor Disponível</p>
            <p className="text-lg font-bold text-emerald-600">
              R$ {programa.valor_disponivel.toLocaleString('pt-BR')}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50">
            <p className="text-xs text-muted-foreground">Período</p>
            <p className="text-lg font-bold capitalize">{programa.periodo_execucao}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50">
            <p className="text-xs text-muted-foreground">Risco de Perda</p>
            <p className="text-lg font-bold">{programa.risco_perda}</p>
          </div>
        </div>

        {/* Condicionalidades */}
        <div className="space-y-3">
          <h3 className="font-bold flex items-center gap-2">
            <FileWarning className="h-5 w-5" />
            Condicionalidades
          </h3>
          {programa.condicionalidades.map(cond => (
            <div key={cond.id} className="p-4 rounded-xl border bg-white">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <Badge variant="outline" className="text-xs">{cond.codigo}</Badge>
                  <p className="font-semibold text-sm">{cond.descricao}</p>
                  <p className="text-xs text-muted-foreground">
                    Tipo: {cond.tipo} · Sistema: {cond.sistema_origem} · Peso: {cond.peso}/10
                  </p>
                </div>
                <Badge className={
                  cond.status === 'CUMPRIDA' ? 'bg-emerald-100 text-emerald-800' :
                    cond.status === 'PENDENTE' ? 'bg-amber-100 text-amber-800' :
                      cond.status === 'ATRASADA' ? 'bg-orange-100 text-orange-800' :
                        'bg-rose-100 text-rose-800'
                }>
                  {cond.status}
                </Badge>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">
                Prazo: {cond.data_limite.toLocaleDateString('pt-BR')}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default FNDEDashboard;
