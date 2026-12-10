import { localDB } from './storage';
import { LocalQueryBuilder } from './query-builder';
import { executeLocalRPC } from './rpc';
import { localAuth } from './auth';

function fileToDataUrl(file: Blob | File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

const localStorageBucket = {
  from(bucket: string) {
    return {
      async upload(path: string, file: Blob | File) {
        await localDB.init();
        const dataUrl = await fileToDataUrl(file);
        const files = localDB.getTable('_local_files');
        const fullKey = `${bucket}/${path}`;
        const existingIdx = files.findIndex((f) => f.key === fullKey);
        const record = {
          id: fullKey,
          key: fullKey,
          bucket,
          path,
          data_url: dataUrl,
          updated_at: new Date().toISOString(),
        };
        if (existingIdx >= 0) {
          const next = [...files];
          next[existingIdx] = record;
          await localDB.setTable('_local_files', next);
        } else {
          await localDB.setTable('_local_files', [...files, record]);
        }
        return { data: { path }, error: null };
      },

      getPublicUrl(path: string) {
        const fullKey = `${bucket}/${path}`;
        const files = localDB.getTable('_local_files');
        const found = files.find((f) => f.key === fullKey);
        return {
          data: {
            publicUrl: found?.data_url || '',
          },
        };
      },

      async remove(paths: string[]) {
        await localDB.init();
        const keys = new Set(paths.map((p) => `${bucket}/${p}`));
        const next = localDB.getTable('_local_files').filter((f) => !keys.has(f.key));
        await localDB.setTable('_local_files', next);
        return { data: paths, error: null };
      },
    };
  },
};

function createLocalChannel(name: string) {
  const handlers: { table?: string; cb: (payload: any) => void }[] = [];
  let unsub: (() => void) | null = null;

  const channelObj = {
    on(_type: string, filter: any, callback: (payload: any) => void) {
      handlers.push({ table: filter?.table, cb: callback });
      return channelObj;
    },
    subscribe(statusCb?: (status: string) => void) {
      unsub = localDB.onChange((changedTable) => {
        for (const h of handlers) {
          if (!h.table || changedTable === '*' || h.table === changedTable) {
            h.cb({ eventType: '*', table: changedTable, new: {}, old: {} });
          }
        }
      });
      if (statusCb) setTimeout(() => statusCb('SUBSCRIBED'), 0);
      return channelObj;
    },
    unsubscribe() {
      if (unsub) unsub();
    },
  };
  void name;
  return channelObj;
}

export function createLocalSupabaseClient(): any {
  return {
    from(table: string) {
      return new LocalQueryBuilder(table);
    },
    rpc(fnName: string, params?: Record<string, any>) {
      return executeLocalRPC(fnName, params);
    },
    auth: localAuth,
    storage: localStorageBucket,
    channel(name: string) {
      return createLocalChannel(name);
    },
    removeChannel(ch: any) {
      if (ch && typeof ch.unsubscribe === 'function') ch.unsubscribe();
    },
    functions: {
      async invoke(fnName: string, _opts?: any) {
        console.info(`[OfflineMode] Edge function "${fnName}" skipped in offline mode.`);
        return { data: null, error: null };
      },
    },
  };
}

export { localDB };

