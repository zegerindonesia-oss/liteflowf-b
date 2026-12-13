import { localDB } from './local-db/storage';

const CONFIG_KEY = 'zeger_gdrive_config_v1';
const TOKEN_KEY = 'zeger_gdrive_token_v1';
const DRIVE_FOLDER_NAME = 'ZegerPOS_Data';
const BACKUP_FILE_NAME = 'zeger_pos_backup.json';
const SHEET_FILE_NAME = 'ZegerPOS_Laporan_Live';

export interface GoogleDriveConfig {
  clientId: string;
  autoSync: boolean;
  syncIntervalMinutes: number;
  folderId?: string;
  backupFileId?: string;
  spreadsheetId?: string;
  lastSyncAt?: string;
  lastSyncStatus?: 'success' | 'error';
  lastSyncMessage?: string;
}

interface StoredToken {
  access_token: string;
  expires_at: number;
}

const DEFAULT_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '1055596121903-vrg425vhgnpsuvekshjaanjsvjkjdjfq.apps.googleusercontent.com';

export function getDriveConfig(): GoogleDriveConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      clientId: parsed.clientId || DEFAULT_CLIENT_ID,
      autoSync: parsed.autoSync ?? true,
      syncIntervalMinutes: parsed.syncIntervalMinutes ?? 5,
      folderId: parsed.folderId,
      backupFileId: parsed.backupFileId,
      spreadsheetId: parsed.spreadsheetId,
      lastSyncAt: parsed.lastSyncAt,
      lastSyncStatus: parsed.lastSyncStatus,
      lastSyncMessage: parsed.lastSyncMessage,
    };
  } catch {
    return { clientId: DEFAULT_CLIENT_ID, autoSync: true, syncIntervalMinutes: 5 };
  }
}

export function saveDriveConfig(patch: Partial<GoogleDriveConfig>): GoogleDriveConfig {
  const next = { ...getDriveConfig(), ...patch };
  localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('zeger-gdrive-updated'));
  return next;
}

export function getStoredAccessToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const parsed: StoredToken = JSON.parse(raw);
    if (Date.now() >= parsed.expires_at - 60_000) return null;
    return parsed.access_token;
  } catch {
    return null;
  }
}

function setStoredAccessToken(token: string, expiresInSec = 3600) {
  const payload: StoredToken = {
    access_token: token,
    expires_at: Date.now() + expiresInSec * 1000,
  };
  localStorage.setItem(TOKEN_KEY, JSON.stringify(payload));
  window.dispatchEvent(new Event('zeger-gdrive-updated'));
}

export function disconnectGoogleDrive() {
  localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event('zeger-gdrive-updated'));
}

function loadGisScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as any).google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Gagal memuat Google Identity Services')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Gagal memuat Google Identity Services (cek koneksi internet)'));
    document.head.appendChild(script);
  });
}

export async function connectGoogleDrive(customClientId?: string): Promise<string> {
  const cfg = customClientId ? saveDriveConfig({ clientId: customClientId.trim() }) : getDriveConfig();
  if (!cfg.clientId) {
    throw new Error('Google OAuth Client ID belum diisi. Masukkan Client ID terlebih dahulu.');
  }

  await loadGisScript();

  return new Promise((resolve, reject) => {
    const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
      client_id: cfg.clientId,
      scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/spreadsheets',
      callback: (resp: any) => {
        if (resp.error) {
          reject(new Error(resp.error_description || resp.error));
          return;
        }
        setStoredAccessToken(resp.access_token, Number(resp.expires_in) || 3600);
        resolve(resp.access_token);
      },
    });
    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

async function driveFetch(url: string, token: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Google API Error (${res.status}): ${txt.slice(0, 200)}`);
  }
  return res.json();
}

async function findOrCreateFolder(token: string): Promise<string> {
  const cfg = getDriveConfig();
  if (cfg.folderId) {
    try {
      const check = await driveFetch(
        `https://www.googleapis.com/drive/v3/files/${cfg.folderId}?fields=id,trashed`,
        token
      );
      if (check?.id && !check.trashed) return check.id;
    } catch {
      // recreate if deleted
    }
  }

  const q = encodeURIComponent(
    `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const search = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, token);
  if (search.files?.length > 0) {
    saveDriveConfig({ folderId: search.files[0].id });
    return search.files[0].id;
  }

  const created = await driveFetch('https://www.googleapis.com/drive/v3/files', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  saveDriveConfig({ folderId: created.id });
  return created.id;
}

async function uploadBackupJson(token: string, folderId: string): Promise<string> {
  const snapshot = await localDB.exportSnapshot();
  const content = JSON.stringify(snapshot);
  const cfg = getDriveConfig();

  let fileId = cfg.backupFileId;
  if (!fileId) {
    const q = encodeURIComponent(`name='${BACKUP_FILE_NAME}' and '${folderId}' in parents and trashed=false`);
    const search = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`, token);
    if (search.files?.length > 0) fileId = search.files[0].id;
  }

  const metadata = fileId
    ? { name: BACKUP_FILE_NAME }
    : { name: BACKUP_FILE_NAME, parents: [folderId] };

  const boundary = '-------zegerposboundary314159';
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    JSON.stringify(metadata) +
    `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n` +
    content +
    `\r\n--${boundary}--`;

  const uploadUrl = fileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`;

  const res = await driveFetch(uploadUrl, token, {
    method: fileId ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });

  saveDriveConfig({ backupFileId: res.id });
  return res.id;
}

const SHEET_TABS = ['Transaksi', 'Item_Terjual', 'Stok_Inventori', 'Keuangan', 'Shift_Kasir'];

async function findOrCreateSpreadsheet(token: string, folderId: string): Promise<string> {
  const cfg = getDriveConfig();
  let spreadsheetId = cfg.spreadsheetId;

  if (spreadsheetId) {
    try {
      const check = await driveFetch(
        `https://www.googleapis.com/drive/v3/files/${spreadsheetId}?fields=id,trashed`,
        token
      );
      if (check?.id && !check.trashed) return spreadsheetId;
    } catch {
      spreadsheetId = undefined;
    }
  }

  const q = encodeURIComponent(
    `name='${SHEET_FILE_NAME}' and mimeType='application/vnd.google-apps.spreadsheet' and '${folderId}' in parents and trashed=false`
  );
  const search = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`, token);
  if (search.files?.length > 0) {
    spreadsheetId = search.files[0].id;
    saveDriveConfig({ spreadsheetId });
    return spreadsheetId!;
  }

  const created = await driveFetch('https://sheets.googleapis.com/v4/spreadsheets', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      properties: { title: SHEET_FILE_NAME },
      sheets: SHEET_TABS.map((title) => ({ properties: { title } })),
    }),
  });

  spreadsheetId = created.spreadsheetId;
  // Move spreadsheet into ZegerPOS_Data folder
  await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${spreadsheetId}?addParents=${folderId}&fields=id`,
    token,
    { method: 'PATCH' }
  );

  saveDriveConfig({ spreadsheetId });
  return spreadsheetId!;
}

export function buildLookerSheetsPayload() {
  const branches = localDB.getTable('branches');
  const branchMap = new Map(branches.map((b) => [b.id, b.name]));
  const products = localDB.getTable('products');
  const prodMap = new Map(products.map((p) => [p.id, p]));

  const txs = localDB.getTable('pos_transactions');
  const txRows: any[][] = [
    ['Tanggal', 'Jam', 'No_Struk', 'Cabang', 'Kasir', 'Mode_Order', 'Metode_Bayar', 'Subtotal', 'Diskon', 'Pajak', 'Total', 'Status'],
    ...txs.map((t) => {
      const dt = new Date(t.created_at || Date.now());
      return [
        dt.toISOString().slice(0, 10),
        dt.toTimeString().slice(0, 8),
        t.transaction_number || t.id,
        branchMap.get(t.branch_id) || 'Outlet Utama',
        t.cashier_name || 'Kasir',
        t.order_mode || 'dine_in',
        t.payment_method || 'cash',
        Number(t.subtotal_amount ?? t.total_amount ?? 0),
        Number(t.discount_amount ?? 0),
        Number(t.tax_amount ?? 0),
        Number(t.total_amount ?? 0),
        t.is_voided ? 'VOID' : t.status || 'completed',
      ];
    }),
  ];

  const txMap = new Map(txs.map((t) => [t.id, t]));
  const txItems = localDB.getTable('pos_transaction_items');
  const itemRows: any[][] = [
    ['Tanggal', 'No_Struk', 'Cabang', 'Produk', 'Kategori', 'Qty', 'Harga_Satuan', 'Total_Harga', 'HPP_Estimasi'],
    ...txItems.map((it) => {
      const tx = txMap.get(it.transaction_id);
      const prod = prodMap.get(it.product_id);
      const dt = new Date(it.created_at || tx?.created_at || Date.now());
      const qty = Number(it.quantity ?? 1);
      return [
        dt.toISOString().slice(0, 10),
        tx?.transaction_number || it.transaction_id,
        branchMap.get(tx?.branch_id) || 'Outlet Utama',
        it.product_name || prod?.name || 'Produk',
        prod?.category || 'Umum',
        qty,
        Number(it.unit_price ?? it.price ?? 0),
        Number(it.total_price ?? it.subtotal ?? 0),
        Number(prod?.cost_price ?? 0) * qty,
      ];
    }),
  ];

  const inv = localDB.getTable('inventory');
  const stockRows: any[][] = [
    ['Cabang', 'Produk', 'Kategori', 'Stok_Saat_Ini', 'Stok_Minimum', 'Harga_Jual', 'Terakhir_Update'],
    ...inv.map((i) => {
      const prod = prodMap.get(i.product_id);
      return [
        branchMap.get(i.branch_id) || 'Outlet Utama',
        prod?.name || i.product_id,
        prod?.category || 'Umum',
        Number(i.stock_quantity ?? 0),
        Number(i.min_stock ?? 0),
        Number(prod?.price ?? 0),
        i.last_updated || i.updated_at || '',
      ];
    }),
  ];

  const expenses = [
    ...localDB.getTable('operational_expenses'),
    ...localDB.getTable('daily_operational_expenses'),
  ];
  const financeRows: any[][] = [
    ['Tanggal', 'Cabang', 'Kategori', 'Keterangan', 'Nominal'],
    ...expenses.map((e) => [
      String(e.expense_date || e.created_at || '').slice(0, 10),
      branchMap.get(e.branch_id) || 'Outlet Utama',
      e.category || 'Operasional',
      e.description || e.notes || '-',
      Number(e.amount ?? 0),
    ]),
  ];

  const shifts = localDB.getTable('shift_management');
  const shiftRows: any[][] = [
    ['Tanggal', 'Cabang', 'Kasir', 'Modal_Awal', 'Kas_Akhir', 'Total_Penjualan', 'Selisih', 'Status'],
    ...shifts.map((s) => [
      String(s.opened_at || s.created_at || '').slice(0, 10),
      branchMap.get(s.branch_id) || 'Outlet Utama',
      s.cashier_name || 'Kasir',
      Number(s.opening_cash ?? 0),
      Number(s.closing_cash ?? 0),
      Number(s.total_sales ?? 0),
      Number(s.cash_difference ?? 0),
      s.status || 'closed',
    ]),
  ];

  return [
    { range: 'Transaksi!A1', values: txRows },
    { range: 'Item_Terjual!A1', values: itemRows },
    { range: 'Stok_Inventori!A1', values: stockRows },
    { range: 'Keuangan!A1', values: financeRows },
    { range: 'Shift_Kasir!A1', values: shiftRows },
  ];
}

async function syncLookerSheets(token: string, spreadsheetId: string) {
  const data = buildLookerSheetsPayload();
  // Clear first so old deleted rows don't linger
  await driveFetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ranges: SHEET_TABS.map((t) => `${t}!A1:Z50000`) }),
  });

  await driveFetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data,
    }),
  });
}

let syncInProgress = false;

export async function syncNowToGoogleDrive(): Promise<{ ok: boolean; message: string; spreadsheetId?: string }> {
  if (syncInProgress) return { ok: false, message: 'Sinkronisasi sedang berjalan...' };
  if (!navigator.onLine) return { ok: false, message: 'Perangkat sedang offline' };

  const token = getStoredAccessToken();
  if (!token) return { ok: false, message: 'Belum login Google Drive (atau sesi habis)' };

  syncInProgress = true;
  try {
    const folderId = await findOrCreateFolder(token);
    await uploadBackupJson(token, folderId);
    const spreadsheetId = await findOrCreateSpreadsheet(token, folderId);
    await syncLookerSheets(token, spreadsheetId);

    const now = new Date().toISOString();
    saveDriveConfig({
      lastSyncAt: now,
      lastSyncStatus: 'success',
      lastSyncMessage: 'Backup & Google Sheets Looker Studio tersinkron',
    });
    return { ok: true, message: 'Sinkronisasi Google Drive & Looker Studio berhasil!', spreadsheetId };
  } catch (err: any) {
    const msg = err?.message || 'Gagal sinkronisasi ke Google Drive';
    saveDriveConfig({ lastSyncStatus: 'error', lastSyncMessage: msg });
    return { ok: false, message: msg };
  } finally {
    syncInProgress = false;
  }
}

export async function restoreFromGoogleDrive(): Promise<{ ok: boolean; message: string }> {
  if (!navigator.onLine) return { ok: false, message: 'Perangkat sedang offline' };
  const token = getStoredAccessToken();
  if (!token) return { ok: false, message: 'Silakan hubungkan Google Drive terlebih dahulu' };

  try {
    const folderId = await findOrCreateFolder(token);
    const q = encodeURIComponent(`name='${BACKUP_FILE_NAME}' and '${folderId}' in parents and trashed=false`);
    const search = await driveFetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`, token);
    if (!search.files?.length) {
      return { ok: false, message: 'File backup zeger_pos_backup.json belum ditemukan di Google Drive Anda' };
    }
    const fileId = search.files[0].id;
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Gagal mengunduh file backup');
    const snapshot = await res.json();
    await localDB.importSnapshot(snapshot);
    return { ok: true, message: 'Data berhasil di-restore dari Google Drive!' };
  } catch (err: any) {
    return { ok: false, message: err?.message || 'Gagal restore dari Google Drive' };
  }
}

// Auto-sync listener (debounced when localDB changes and online + autoSync enabled)
let autoSyncTimer: ReturnType<typeof setTimeout> | null = null;
export function initGoogleDriveAutoSync() {
  if (typeof window === 'undefined') return;
  window.addEventListener('local-db-changed', () => {
    const cfg = getDriveConfig();
    if (!cfg.autoSync || !navigator.onLine || !getStoredAccessToken()) return;
    if (autoSyncTimer) clearTimeout(autoSyncTimer);
    autoSyncTimer = setTimeout(() => {
      syncNowToGoogleDrive();
    }, 15_000); // Debounce 15s after last transaction/edit
  });
}

