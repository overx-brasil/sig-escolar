export interface OfflineRecord {
  id: string;
  type: "boarding" | "attendance";
  data: any;
  timestamp: string;
  synced: boolean;
}

export class OfflineSyncManager {
  private static STORAGE_KEY = "sigescolar_offline_records";
  private static instance: OfflineSyncManager;

  private constructor() {}

  public static getInstance(): OfflineSyncManager {
    if (!OfflineSyncManager.instance) {
      OfflineSyncManager.instance = new OfflineSyncManager();
    }
    return OfflineSyncManager.instance;
  }

  /**
   * Saves a record locally when offline
   */
  async saveRecord(type: "boarding" | "attendance", data: any) {
    const records = this.getRecords();
    const newRecord: OfflineRecord = {
      id: crypto.randomUUID(),
      type,
      data,
      timestamp: new Date().toISOString(),
      synced: false
    };
    
    records.push(newRecord);
    localStorage.setItem(OfflineSyncManager.STORAGE_KEY, JSON.stringify(records));
    console.log(`[OfflineSync] Record saved locally: ${type}`);
    return newRecord;
  }

  /**
   * Syncs all pending records with the server
   */
  async syncPending(apiCall: (record: OfflineRecord) => Promise<boolean>) {
    const records = this.getRecords();
    const pending = records.filter(r => !r.synced);
    
    if (pending.length === 0) return;

    console.log(`[OfflineSync] Syncing ${pending.length} records...`);
    
    for (const record of pending) {
      try {
        const success = await apiCall(record);
        if (success) record.synced = true;
      } catch (e) {
        console.error(`[OfflineSync] Failed to sync record ${record.id}`, e);
      }
    }

    localStorage.setItem(OfflineSyncManager.STORAGE_KEY, JSON.stringify(records));
  }

  private getRecords(): OfflineRecord[] {
    const stored = localStorage.getItem(OfflineSyncManager.STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  }

  clearSynced() {
    const kept = this.getRecords().filter(r => !r.synced);
    localStorage.setItem(OfflineSyncManager.STORAGE_KEY, JSON.stringify(kept));
  }
}

export const offlineSync = OfflineSyncManager.getInstance();
