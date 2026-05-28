import { get, set, del } from 'idb-keyval';
import {
  PersistedClient,
  Persister,
} from '@tanstack/react-query-persist-client';

/**
 * Creates an IndexedDB persister for TanStack Query using idb-keyval.
 * This stores the query cache in IndexedDB for faster subsequent loads.
 */
export function createIndexedDBPersister(idbKey: string = 'sigescolar-query-cache'): Persister {
  return {
    persistClient: async (client: PersistedClient) => {
      await set(idbKey, client);
    },
    restoreClient: async () => {
      return await get<PersistedClient>(idbKey);
    },
    removeClient: async () => {
      await del(idbKey);
    },
  };
}
