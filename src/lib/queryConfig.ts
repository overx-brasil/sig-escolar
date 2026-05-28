/**
 * Configuração padrão do TanStack Query para toda a aplicação.
 * 
 * Diretrizes de cache:
 * - staleTime: 30s (dados ficam "frescos" por 30 segundos antes de refetch)
 * - gcTime: 24h (dados removidos do cache após 24h de inatividade)
 * - retry: 1 (tentar apenas 1 vez em caso de erro)
 * - refetchOnWindowFocus: false (evitar requisições desnecessárias)
 * 
 * Para queries específicas, sobrescreva no componente:
 *   useQuery({ queryKey, queryFn, staleTime: Infinity }) // dados estáticos
 *   useQuery({ queryKey, queryFn, staleTime: 0 }) // sempre refetch
 */

import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5, // 5 minutos (balance entre frescor e performance)
      gcTime: 1000 * 60 * 60 * 24, // 24 horas (cache persistente)
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      refetchOnMount: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

/**
 * Configuração para dados estáticos (pouco alteram).
 * Use como opção em useQuery para dados que mudam raramente.
 */
export const STATIC_QUERY_OPTIONS = {
  staleTime: 1000 * 60 * 30, // 30 minutos
  gcTime: 1000 * 60 * 60 * 48, // 48 horas
} as const;

/**
 * Configuração para dados em tempo real (alteram frequentemente).
 * Use para dashboards, métricas e dados operacionais críticos.
 */
export const REALTIME_QUERY_OPTIONS = {
  staleTime: 0, // sempre refetch ao montar
  gcTime: 1000 * 60 * 10, // 10 minutos
} as const;

/**
 * Configuração para dados de formulários/dropdowns.
 * Use para options de selects e dados de referência.
 */
export const FORM_QUERY_OPTIONS = {
  staleTime: 1000 * 60 * 15, // 15 minutos
  gcTime: 1000 * 60 * 60, // 1 hora
} as const;
