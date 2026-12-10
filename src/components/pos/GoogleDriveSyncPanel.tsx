import { useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  FileSpreadsheet,
  BarChart3,
  RefreshCw,
  Upload,
  CheckCircle2,
  AlertCircle,
  Settings2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  buildLookerSheetsPayload,
  connectGoogleDrive,
  disconnectGoogleDrive,
  getDriveConfig,
  getStoredAccessToken,
  restoreFromGoogleDrive,
  saveDriveConfig,
  syncNowToGoogleDrive,
} from '@/lib/google-drive-sync';
import { localDB } from '@/lib/local-db';

export const GoogleDriveSyncPanel = () => {
  const [cfg, setCfg] = useState(getDriveConfig());
  const [connected, setConnected] = useState(Boolean(getStoredAccessToken()));
  const [clientIdInput, setClientIdInput] = useState(cfg.clientId);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportExcel = () => {
    try {
      const sheets = buildLookerSheetsPayload();
      const wb = XLSX.utils.book_new();
      for (const s of sheets) {
        const tabName = s.range.split('!')[0];
        const ws = XLSX.utils.aoa_to_sheet(s.values);
        XLSX.utils.book_append_sheet(wb, ws, tabName);
      }
      const filename = `ZegerPOS_Laporan_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(wb, filename);
      toast.success(`File Excel "${filename}" berhasil diunduh (bisa langsung dibuka di Excel / Google Sheets)`);
    } catch (err: any) {
      toast.error(err?.message || 'Gagal export Excel');
    }
  };

  useEffect(() => {
    const refresh = () => {
      setCfg(getDriveConfig());
      setConnected(Boolean(getStoredAccessToken()));
    };
    window.addEventListener('zeger-gdrive-updated', refresh);
    return () => window.removeEventListener('zeger-gdrive-updated', refresh);
  }, []);

  const handleConnect = async () => {
    try {
      setBusy(true);
      await connectGoogleDrive(clientIdInput);
      toast.success('Google Drive berhasil terhubung!');
      const res = await syncNowToGoogleDrive();
      if (res.ok) toast.success(res.message);
    } catch (err: any) {
      toast.error(err?.message || 'Gagal menghubungkan Google Drive');
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async () => {
    setBusy(true);
    const res = await syncNowToGoogleDrive();
    setBusy(false);
    res.ok ? toast.success(res.message) : toast.error(res.message);
  };

  const handleRestoreDrive = async () => {
    if (!confirm('Restore data dari Google Drive? Data lokal saat ini akan digantikan dengan backup terbaru di Drive.')) return;
    setBusy(true);
    const res = await restoreFromGoogleDrive();
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      setTimeout(() => window.location.reload(), 800);
    } else {
      toast.error(res.message);
    }
  };

  const handleExportLocal = async () => {
    const snap = await localDB.exportSnapshot();
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zeger-pos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('File backup lokal berhasil diunduh');
  };

  const handleImportLocal = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      await localDB.importSnapshot(json);
      toast.success('Backup lokal berhasil di-restore!');
      setTimeout(() => window.location.reload(), 800);
    } catch (err: any) {
      toast.error(err?.message || 'File backup tidak valid');
    }
  };

  const sheetUrl = cfg.spreadsheetId
    ? `https://docs.google.com/spreadsheets/d/${cfg.spreadsheetId}`
    : null;

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <div className="rounded-2xl border bg-background p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${connected ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground'}`}>
              {connected ? <Cloud className="h-5 w-5" /> : <CloudOff className="h-5 w-5" />}
            </div>
            <div>
              <div className="font-bold">Google Drive & Looker Studio Sync</div>
              <div className="text-xs text-muted-foreground">
                {connected ? 'Terhubung ke Google Drive Anda (Gratis, tanpa biaya server)' : 'Belum terhubung — data tetap aman tersimpan offline di perangkat ini'}
              </div>
            </div>
          </div>

          {connected ? (
            <div className="flex items-center gap-2">
              <Button onClick={handleSync} disabled={busy} size="sm" className="rounded-xl">
                <RefreshCw className={`h-4 w-4 mr-1.5 ${busy ? 'animate-spin' : ''}`} /> Sync Sekarang
              </Button>
              <Button onClick={disconnectGoogleDrive} variant="outline" size="sm" className="rounded-xl">
                Putuskan
              </Button>
            </div>
          ) : null}
        </div>

        {!connected && (
          <div className="space-y-3 pt-2 border-t">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Backup otomatis ke folder <strong>ZegerPOS_Data</strong> &amp; Google Sheet <strong>ZegerPOS_Laporan_Live</strong> di Google Drive Anda.
              </p>
              <div className="flex items-center gap-2">
                <Button onClick={handleConnect} disabled={busy || !clientIdInput.trim()} className="rounded-xl shrink-0">
                  <Cloud className="h-4 w-4 mr-1.5" /> Hubungkan Google Drive
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="rounded-xl text-xs"
                  title="Pengaturan Client ID"
                >
                  <Settings2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
            {(showAdvanced || !clientIdInput.trim()) && (
              <div className="space-y-1.5 rounded-xl bg-muted/50 p-3">
                <Label className="text-xs">Google OAuth Client ID (isi 1x oleh Developer/Owner)</Label>
                <Input
                  value={clientIdInput}
                  onChange={(e) => setClientIdInput(e.target.value)}
                  placeholder="xxxxxx.apps.googleusercontent.com"
                  className="rounded-xl text-xs bg-background"
                />
                <p className="text-[11px] text-muted-foreground">
                  Tip Developer: isi <code>VITE_GOOGLE_CLIENT_ID</code> di file <code>.env</code> sebelum build APK agar pembeli tinggal klik <strong>Hubungkan Google Drive</strong> tanpa perlu mengisi apapun.
                </p>
              </div>
            )}
          </div>
        )}

        {connected && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t text-sm">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <Switch
                checked={cfg.autoSync}
                onCheckedChange={(v) => setCfg(saveDriveConfig({ autoSync: v }))}
              />
              <span className="font-medium">Auto-Sync otomatis setelah transaksi (saat online)</span>
            </label>
            <Button onClick={handleRestoreDrive} disabled={busy} variant="outline" size="sm" className="rounded-xl">
              <Download className="h-4 w-4 mr-1.5" /> Restore dari Drive
            </Button>
          </div>
        )}

        {cfg.lastSyncAt && (
          <div className={`text-xs flex items-center gap-1.5 ${cfg.lastSyncStatus === 'error' ? 'text-destructive' : 'text-emerald-600'}`}>
            {cfg.lastSyncStatus === 'error' ? <AlertCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            <span>
              Sync terakhir: {new Date(cfg.lastSyncAt).toLocaleString('id-ID')} — {cfg.lastSyncMessage}
            </span>
          </div>
        )}
      </div>

      {/* Looker Studio Online Dashboard Card */}
      <div className="rounded-2xl border bg-background p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="h-5 w-5 text-primary" />
          <div>
            <div className="font-bold">Dashboard Online Owner (Google Looker Studio)</div>
            <div className="text-xs text-muted-foreground">
              Pantau omzet, produk terlaris, stok & pengeluaran secara online dari HP/Laptop mana saja.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={handleExportExcel} size="sm" className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white">
            <FileSpreadsheet className="h-4 w-4 mr-1.5" /> Export Excel (.xlsx)
          </Button>
          {sheetUrl && (
            <Button variant="outline" size="sm" className="rounded-xl" onClick={() => window.open(sheetUrl, '_blank')}>
              <FileSpreadsheet className="h-4 w-4 mr-1.5 text-emerald-600" /> Buka Google Sheet Live <ExternalLink className="h-3 w-3 ml-1" />
            </Button>
          )}
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => window.open('https://lookerstudio.google.com/', '_blank')}>
            <BarChart3 className="h-4 w-4 mr-1.5 text-blue-600" /> Buka Google Looker Studio <ExternalLink className="h-3 w-3 ml-1" />
          </Button>
        </div>

        <ol className="text-xs text-muted-foreground list-decimal pl-4 space-y-1">
          <li>Klik <strong>Hubungkan Google Drive</strong> lalu <strong>Sync Sekarang</strong> — aplikasi otomatis membuat file <code>ZegerPOS_Laporan_Live</code> (5 tab: Transaksi, Item_Terjual, Stok_Inventori, Keuangan, Shift_Kasir).</li>
          <li>Buka <strong>Google Looker Studio</strong> &rarr; Create &rarr; Data Source &rarr; pilih <strong>Google Sheets</strong> &rarr; pilih <code>ZegerPOS_Laporan_Live</code>.</li>
          <li>Owner dapat membuka link Looker Studio tersebut kapan saja untuk melihat laporan realtime tanpa menyentuh perangkat kasir.</li>
        </ol>
      </div>

      {/* Manual Local Backup */}
      <div className="rounded-2xl border bg-background p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-semibold text-sm">Backup / Restore File Lokal (.json)</div>
          <div className="text-xs text-muted-foreground">Simpan salinan database ke memori HP atau kirim via WhatsApp.</div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="rounded-xl" onClick={handleExportLocal}>
            <Download className="h-4 w-4 mr-1.5" /> Export JSON
          </Button>
          <Button variant="outline" size="sm" className="rounded-xl" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4 mr-1.5" /> Import JSON
          </Button>
          <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImportLocal} />
        </div>
      </div>
    </div>
  );
};

