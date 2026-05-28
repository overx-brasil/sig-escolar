/**
 * ============================================================================
 * PÁGINA: Dashboard Parceiro (/parceiro/dashboard)
 * ============================================================================
 * Cockpit de gestão de carteira de municípios para Consultores e Contadores.
 */

import { useQuery } from '@tanstack/react-query';

import { PageTransition } from '@/components/ui/page-transition';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Building2,
  AlertTriangle,
  Calendar,
  ArrowRight,
  Bell,
  Clock,
  Download
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface MunicipioCarteira {
  id: string;
  name: string;
  score_maturidade: number;
  recurso_elegivel: number;
  pendencias_criticas: number;
  proximo_prazo: string;
}

interface AlertaParceiro {
  id: string;
  municipio_nome: string;
  tipo: string;
  titulo: string;
  urgencia: string;
  recurso_risco: number;
  prazo: string;
}

export default function ParceiroDashboardPage() {
  const { profile } = useAuth();
  // Mock partner_id para demonstração (em produção viria do perfil)
  const partnerId = profile?.id || '';

  // Buscar municípios da carteira
  const { data: municipios } = useQuery({
    queryKey: ['partner-municipios', partnerId],
    queryFn: async () => {
      // Simulação de dados
      return [
        { id: '1', name: 'Santa Quitéria', score_maturidade: 85, recurso_elegivel: 1200000, pendencias_criticas: 1, proximo_prazo: '15/05/2025' },
        { id: '2', name: 'Irauçuba', score_maturidade: 62, recurso_elegivel: 800000, pendencias_criticas: 3, proximo_prazo: '30/04/2025' },
        { id: '3', name: 'Forquilha', score_maturidade: 40, recurso_elegivel: 400000, pendencias_criticas: 5, proximo_prazo: '10/04/2025' },
      ] as MunicipioCarteira[];
    },
  });

  // Buscar alertas críticos
  const { data: alertas } = useQuery({
    queryKey: ['partner-alertas', partnerId],
    queryFn: async () => {
      return [
        { id: '1', municipio_nome: 'Forquilha', tipo: 'RISCO_RECURSO', titulo: 'CAC Inativo', urgencia: 'URGENTE', recurso_risco: 200000, prazo: '10/04/2025' },
        { id: '2', municipio_nome: 'Irauçuba', tipo: 'PRAZO_PROXIMO', titulo: 'Prestação SIOPE', urgencia: 'ALTA', recurso_risco: 0, prazo: '30/04/2025' },
      ] as AlertaParceiro[];
    },
  });

  // Totais
  const totalRecursos = municipios?.reduce((acc, m) => acc + m.recurso_elegivel, 0) || 0;
  const totalPendencias = municipios?.reduce((acc, m) => acc + m.pendencias_criticas, 0) || 0;

  return (
    <PageTransition>
      <div className="space-y-8 max-w-7xl mx-auto p-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Cockpit do Parceiro</h1>
            <p className="text-muted-foreground mt-1">
              Gestão centralizada de {municipios?.length || 0} municípios na carteira
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              Relatório Consolidado
            </Button>
            <Button className="gap-2">
              <Bell className="h-4 w-4" />
              Notificar Secretários
            </Button>
          </div>
        </div>

        {/* KPIs Gerais */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Municípios Ativos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black">{municipios?.length || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Recursos Elegíveis Totais</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-emerald-600">
                R$ {(totalRecursos / 1000000).toFixed(1)}M
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pendências Críticas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-rose-600">{totalPendencias}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Score Médio da Carteira</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-blue-600">
                {municipios ? Math.round(municipios.reduce((acc, m) => acc + m.score_maturidade, 0) / municipios.length) : 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Grade de Municípios */}
        <div>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Municípios na Carteira
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {municipios?.map((mun) => (
              <Card key={mun.id} className="hover:shadow-lg transition-shadow border-t-4 border-t-blue-500">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{mun.name}</CardTitle>
                    <Badge variant="outline">{mun.score_maturidade}%</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Progress value={mun.score_maturidade} className="h-2" />
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-muted-foreground text-xs">Elegível</p>
                      <p className="font-semibold text-emerald-600">R$ {(mun.recurso_elegivel / 1000).toFixed(0)}k</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">Pendências</p>
                      <p className="font-semibold text-rose-600">{mun.pendencias_criticas}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground bg-slate-50 p-2 rounded">
                    <Clock className="h-3 w-3" />
                    Próximo prazo: {mun.proximo_prazo}
                  </div>
                  <Button variant="outline" size="sm" className="w-full gap-2">
                    Ver Detalhes
                    <ArrowRight className="h-3 w-3" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Alertas Críticos */}
        <Card className="border-rose-200 bg-rose-50/30">
          <CardHeader>
            <CardTitle className="text-rose-900 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Alertas Críticos (Ação Necessária)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {alertas?.map((alerta) => (
                <div key={alerta.id} className="flex items-start gap-4 p-4 bg-white rounded-xl border border-rose-100 shadow-sm">
                  <div className={`p-2 rounded-full ${alerta.urgencia === 'URGENTE' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-sm text-slate-900">{alerta.municipio_nome}: {alerta.titulo}</p>
                        <p className="text-xs text-slate-500 mt-1">Prazo: {alerta.prazo}</p>
                      </div>
                      {alerta.recurso_risco > 0 && (
                        <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100">
                          R$ {alerta.recurso_risco.toLocaleString('pt-BR')} em risco
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" variant="outline" className="h-7 text-xs">
                        Notificar Secretário
                      </Button>
                      <Button size="sm" className="h-7 text-xs bg-rose-600 hover:bg-rose-700">
                        Abrir Módulo
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Calendário de Obrigações (Simplificado) */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Calendário de Obrigações (Próximos 90 Dias)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { data: '15/04', evento: 'Censo Escolar', tipo: 'CENSO', mun: 'Todos', cor: 'bg-indigo-100 text-indigo-800' },
                { data: '30/04', evento: 'SIOPE Anual', tipo: 'SIOPE', mun: 'Santa Quitéria', cor: 'bg-blue-100 text-blue-800' },
                { data: '10/05', evento: 'Reunião CAC', tipo: 'CAC', mun: 'Forquilha', cor: 'bg-amber-100 text-amber-800' },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-4">
                  <div className="w-16 text-center">
                    <div className="text-lg font-bold text-slate-900">{item.data.split('/')[0]}</div>
                    <div className="text-xs text-slate-500 uppercase">{item.data.split('/')[1]}</div>
                  </div>
                  <div className="h-10 w-px bg-slate-200" />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.evento}</p>
                    <p className="text-xs text-muted-foreground">{item.mun}</p>
                  </div>
                  <Badge className={item.cor}>{item.tipo}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

      </div>
    </PageTransition>
  );
}
