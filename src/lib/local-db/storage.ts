/**
 * Local-First IndexedDB Storage Engine with In-Memory Cache
 * Stores all POS & ERP tables locally on device (zero server cost).
 */

const DB_NAME = 'zeger_offline_erp_db';
const DB_VERSION = 1;
const STORE_TABLES = 'tables';
const STORE_META = 'meta';

export type TableRows = Record<string, any>[];

class LocalDatabaseStorage {
  private cache = new Map<string, TableRows>();
  private dbPromise: Promise<IDBDatabase> | null = null;
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private listeners = new Set<(table: string) => void>();

  private openDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB not available'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_TABLES)) {
          db.createObjectStore(STORE_TABLES);
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.dbPromise;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        const db = await this.openDB();
        const tx = db.transaction(STORE_TABLES, 'readonly');
        const store = tx.objectStore(STORE_TABLES);

        await new Promise<void>((resolve, reject) => {
          const keysReq = store.getAllKeys();
          const valsReq = store.getAll();
          tx.oncomplete = () => {
            const keys = keysReq.result as string[];
            const vals = valsReq.result as TableRows[];
            keys.forEach((k, i) => {
              this.cache.set(k, Array.isArray(vals[i]) ? vals[i] : []);
            });
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        });
      } catch (err) {
        console.warn('[LocalDB] IndexedDB fallback to localStorage:', err);
        try {
          const raw = localStorage.getItem('zeger_local_db_fallback');
          if (raw) {
            const parsed = JSON.parse(raw);
            Object.entries(parsed).forEach(([k, v]) => {
              this.cache.set(k, Array.isArray(v) ? v : []);
            });
          }
        } catch {
          // ignore
        }
      }
      this.initialized = true;
    })();

    return this.initPromise;
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  getTable(table: string): TableRows {
    return this.cache.get(table) || [];
  }

  async setTable(table: string, rows: TableRows, silent = false): Promise<void> {
    await this.init();
    this.cache.set(table, rows);
    await this.persistTable(table, rows);
    if (!silent) {
      this.notifyChange(table);
    }
  }

  private async persistTable(table: string, rows: TableRows): Promise<void> {
    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_TABLES, 'readwrite');
      tx.objectStore(STORE_TABLES).put(rows, table);
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      try {
        const obj: Record<string, TableRows> = {};
        this.cache.forEach((v, k) => {
          obj[k] = v;
        });
        localStorage.setItem('zeger_local_db_fallback', JSON.stringify(obj));
      } catch {
        // ignore quota errors in fallback
      }
    }
  }

  onChange(cb: (table: string) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notifyChange(table: string) {
    this.listeners.forEach((cb) => {
      try {
        cb(table);
      } catch {
        // ignore listener errors
      }
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('local-db-changed', { detail: { table } }));
      if (table === 'pos_kds_tickets' || table === 'pos_kds_ticket_items') {
        try { localStorage.setItem('flow_kds_ping', String(Date.now())); } catch {}
        try {
          if (typeof BroadcastChannel !== 'undefined') {
            const bc = new BroadcastChannel('flow_kds_sync');
            bc.postMessage({ table, at: Date.now() });
            bc.close();
          }
        } catch {}
      }
    }
  }

  async getMeta<T = any>(key: string): Promise<T | null> {
    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(key);
      return await new Promise<T | null>((resolve) => {
        req.onsuccess = () => resolve((req.result as T) ?? null);
        req.onerror = () => resolve(null);
      });
    } catch {
      try {
        const raw = localStorage.getItem(`zeger_meta_${key}`);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }
  }

  async setMeta(key: string, value: any): Promise<void> {
    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(value, key);
      await new Promise<void>((resolve) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      try {
        localStorage.setItem(`zeger_meta_${key}`, JSON.stringify(value));
      } catch {
        // ignore
      }
    }
  }

  async exportSnapshot(): Promise<{ version: number; exportedAt: string; tables: Record<string, TableRows> }> {
    await this.init();
    const tables: Record<string, TableRows> = {};
    this.cache.forEach((rows, name) => {
      tables[name] = rows;
    });
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      tables,
    };
  }

  async importSnapshot(snapshot: { tables: Record<string, TableRows> }): Promise<void> {
    await this.init();
    if (!snapshot?.tables || typeof snapshot.tables !== 'object') {
      throw new Error('Format backup tidak valid');
    }
    for (const [table, rows] of Object.entries(snapshot.tables)) {
      if (Array.isArray(rows)) {
        this.cache.set(table, rows);
        await this.persistTable(table, rows);
      }
    }
    this.notifyChange('*');
  }

  async clearAll(): Promise<void> {
    await this.init();
    this.cache.clear();
    try {
      const db = await this.openDB();
      const tx = db.transaction(STORE_TABLES, 'readwrite');
      tx.objectStore(STORE_TABLES).clear();
      await new Promise<void>((resolve) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      localStorage.removeItem('zeger_local_db_fallback');
    }
    this.notifyChange('*');
  }

  getAllTableNames(): string[] {
    return Array.from(this.cache.keys());
  }
}

export const localDB = new LocalDatabaseStorage();

