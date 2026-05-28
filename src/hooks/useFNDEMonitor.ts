/**
 * ============================================================================
 * HOOK: useFNDEMonitor - Monitoramento de Programas Federais
 * ============================================================================
 * Hook React para gerenciar monitoramento de programas FNDE
 * Inclui alertas automáticos e rastreamento de condicionalidades
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { FNDEProgramaConfig } from '@/services/gov/';
import { useAuth } from '@/contexts/AuthContext';

interface UseFNDEMonitorOptions {
  municipio_ibge?: string;
  autoRefresh?: boolean; // Atualização automática a cada 5 minutos
}

export function useFNDEMonitor(options: UseFNDEMonitorOptions = {}) {
  const { municipio_ibge, autoRefresh = true } = options;
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const [selectedPrograma, setSelectedPrograma] = useState<FNDEProgramaConfig | null>(null);
  const [filterRisco, setFilterRisco] = useState<string>('TODOS');

  // Buscar programas do banco
  const { data: programas, isLoading: loadingProgramas } = useQuery({
    queryKey: ['fnde-programas-db', municipio_ibge || profile?.municipio_ibge],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fnde_programas')
        .select(`
          *,
          condicionalidades:fnde_condicionalidades(count),
          alertas:fnde_alertas(count, unread:count(filter(not(lido.eq.true))))
        `)
        .eq('municipio_ibge', municipio_ibge || profile?.municipio_ibge || '0000000')
        .eq('status', 'ATIVO');

      if (error) throw error;
      return data || [];
    },
    refetchInterval: autoRefresh ? 5 * 60 * 1000 : false, // 5 minutos
  });

  // Buscar alertas não lidos
  const { data: alertas } = useQuery({
    queryKey: ['fnde-alertas', municipio_ibge || profile?.municipio_ibge],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fnde_alertas')
        .select('*')
        .eq('municipio_ibge', municipio_ibge || profile?.municipio_ibge || '0000000')
        .eq('lido', false)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    refetchInterval: autoRefresh ? 2 * 60 * 1000 : false, // 2 minutos para alertas
  });

  // Marcar alerta como lido
  const markAlertAsRead = useMutation({
    mutationFn: async (alertaId: string) => {
      const { error } = await supabase
        .from('fnde_alertas')
        .update({
          lido: true,
          lido_em: new Date().toISOString(),
          lido_por: profile?.id,
        })
        .eq('id', alertaId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fnde-alertas'] });
    },
  });

  // Atualizar status de condicionalidade
  const updateCondicionalidadeStatus = useMutation({
    mutationFn: async ({ condicionalidadeId, status }: { condicionalidadeId: string; status: string }) => {
      const { error } = await supabase
        .from('fnde_condicionalidades')
        .update({
          status,
          data_cumprimento: status === 'CUMPRIDA' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', condicionalidadeId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fnde-programas-db'] });
      queryClient.invalidateQueries({ queryKey: ['fnde-alertas'] });
    },
  });

  // Métricas calculadas
  const metrics = {
    totalProgramas: programas?.length || 0,
    programasEmRisco: programas?.filter(p => p.risco_perda === 'ALTO' || p.risco_perda === 'CRITICO').length || 0,
    totalAlertas: alertas?.length || 0,
    alertasUrgentes: alertas?.filter(a => a.severidade === 'URGENTE').length || 0,
    valorTotalDisponivel: programas?.reduce((acc, p) => acc + (p.valor_disponivel || 0), 0) || 0,
  };

  // Filtrar programas por risco
  const filteredProgramas = filterRisco === 'TODOS'
    ? programas
    : programas?.filter(p => p.risco_perda === filterRisco);

  return {
    // Dados
    programas: filteredProgramas,
    alertas,
    selectedPrograma,
    metrics,
    loading: loadingProgramas,

    // Filtros
    filterRisco,
    setFilterRisco,

    // Ações
    setSelectedPrograma,
    markAlertAsRead: markAlertAsRead.mutateAsync,
    updateCondicionalidadeStatus: updateCondicionalidadeStatus.mutateAsync,

    // Estados de loading
    isMarkingAlert: markAlertAsRead.isPending,
    isUpdatingCondicionalidade: updateCondicionalidadeStatus.isPending,
  };
}

export type { UseFNDEMonitorOptions };
