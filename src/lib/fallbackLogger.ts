import { set, get } from 'idb-keyval';

export interface FallbackEvent {
  timestamp: number;
  status: number | string;
  payload: any;
}

const LOG_KEY = 'sigescolar-fallback-history';

/**
 * Registra evento de fallback (ex: falha de conexão) em IndexedDB.
 */
export async function registerFallback(event: FallbackEvent): Promise<void> {
  const existing = (await get<FallbackEvent[]>(LOG_KEY)) ?? [];
  existing.push(event);
  await set(LOG_KEY, existing);
}

/**
 * Recupera o histórico completo de eventos de fallback.
 */
export async function getFallbackHistory(): Promise<FallbackEvent[]> {
  return (await get<FallbackEvent[]>(LOG_KEY)) ?? [];
}

/**
 * Limpa o histórico (útil para testes ou administração).
 */
export async function clearFallbackHistory(): Promise<void> {
  await del(LOG_KEY);
}