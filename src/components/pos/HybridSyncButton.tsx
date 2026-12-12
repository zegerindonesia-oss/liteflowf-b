import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Cloud, CloudOff, Download, HelpCircle, RefreshCw, Upload, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  connectGoogleDrive,
  getDriveConfig,
  getStoredAccessToken,
  restoreFromGoogleDrive,
  syncNowToGoogleDrive,
} from '@/lib/google-drive-sync';

export const HybridSyncButton = () => {
  const [open, setOpen] = useState(false);
  const [connected, setConnected] = useState(Boolean(getStoredAccessToken()));
  const [cfg, setCfg] = useState(getDriveConfig());
  const [busy, setBusy] = useState<'connect' | 'push' | 'pull' | null>(null);
  const isWeb = !Capacitor.isNativePlatform();

  useEffect(() => {
    const refresh = () => {
      setConnected(Boolean(getStoredAccessToken()));
      setCfg(getDriveConfig());
    };
    window.addEventListener('zeger-gdrive-updated', refresh);
    return () => window.removeEventListener('zeger-gdrive-updated', refresh);
  }, []);

  const handleConnect = async () => {
    try {
      setBusy('connect');
      await connectGoogleDrive();
      setConnected(true);
      toast.success('Akun Google Drive berhasil terhubung!');
    } catch (err: any) {
      toast.error(err?.message || 'Gagal menghubungkan Google Drive. Pastikan Client ID sudah diatur di Pengaturan.');
    } finally {
      setBusy(null);
    }
  };

  const handlePush = async () => {
    setBusy('push');
    const res = await syncNowToGoogleDrive();
    setBusy(null);
    res.ok ? toast.success(res.message) : toast.error(res.message);
  };

  const handlePull = async () => {
    setBusy('pull');
    const res = await restoreFromGoogleDrive();
    setBusy(null);
    if (res.ok) {
      toast.success('Data terbaru dari Google Drive berhasil dimuat! Memuat ulang tampilan...');
      setTimeout(() => window.location.reload(), 900);
    } else {
      toast.error(res.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 rounded-full border-primary/25 bg-white/80 hover:bg-primary/5"
        >
          {connected ? (
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          ) : (
            <CloudOff className="h-3.5 w-3.5 text-muted-foreground" />
          )}
          <RefreshCw className={`h-3.5 w-3.5 text-primary ${busy ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline font-semibold text-xs">
            {isWeb ? 'Update Data Drive' : 'Sync Drive'}
          </span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Cloud className="h-5 w-5 text-primary" />
            Hybrid Sync Google Drive
          </DialogTitle>
          <DialogDescription>
            Sinkronkan data antara <strong>HP/Tablet Kasir</strong> dan <strong>Backoffice Web Owner</strong> secara gratis menggunakan Google Drive pribadi Anda.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Status Koneksi */}
          <div className="flex items-center justify-between rounded-2xl border bg-muted/40 p-3.5">
            <div className="flex items-center gap-2.5">
              {connected ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              ) : (
                <CloudOff className="h-5 w-5 text-amber-600 shrink-0" />
              )}
              <div className="text-xs">
                <div className="font-bold text-foreground">
                  {connected ? 'Google Drive Terhubung' : 'Google Drive Belum Terhubung'}
                </div>
                <div className="text-muted-foreground">
                  {cfg.lastSyncAt
                    ? `Sync terakhir: ${new Date(cfg.lastSyncAt).toLocaleString('id-ID')}`
                    : 'Hubungkan akun Google yang sama di Kasir & Web Owner'}
                </div>
              </div>
            </div>
            <Button size="sm" variant={connected ? 'outline' : 'default'} onClick={handleConnect} disabled={busy !== null}>
              {busy === 'connect' ? 'Menghubungkan...' : connected ? 'Ganti Akun' : 'Hubungkan'}
            </Button>
          </div>

          {/* 2 Aksi Utama */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              variant={isWeb ? 'outline' : 'default'}
              className="h-auto py-3.5 px-4 flex flex-col items-start gap-1 rounded-2xl text-left"
              onClick={handlePush}
              disabled={!connected || busy !== null}
            >
              <span className="flex items-center gap-2 font-bold text-sm">
                <Upload className="h-4 w-4" />
                {busy === 'push' ? 'Mengirim...' : 'Kirim Data ke Drive'}
              </span>
              <span className="text-[11px] opacity-80 font-normal whitespace-normal">
                Dipakai di HP/Tablet Kasir untuk upload transaksi terbaru.
              </span>
            </Button>

            <Button
              variant={isWeb ? 'default' : 'outline'}
              className="h-auto py-3.5 px-4 flex flex-col items-start gap-1 rounded-2xl text-left"
              onClick={handlePull}
              disabled={!connected || busy !== null}
            >
              <span className="flex items-center gap-2 font-bold text-sm">
                <Download className="h-4 w-4" />
                {busy === 'pull' ? 'Mengambil...' : 'Update Data dari Drive'}
              </span>
              <span className="text-[11px] opacity-80 font-normal whitespace-normal">
                Dipakai di Web Owner untuk menarik data terbaru dari kasir.
              </span>
            </Button>
          </div>

          {/* Panduan 3 Langkah untuk User Awam */}
          <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4 space-y-2 text-xs">
            <div className="font-bold text-foreground flex items-center gap-1.5">
              <HelpCircle className="h-4 w-4 text-primary" />
              Panduan Singkat Hybrid (Kasir APK ↔ Web Owner)
            </div>
            <ol className="list-decimal pl-4 space-y-1 text-muted-foreground leading-relaxed">
              <li>
                <strong>Di HP/Tablet Kasir:</strong> Hubungkan akun Google Drive Anda, lalu tekan <strong>Kirim Data ke Drive</strong> setiap selesai shift (atau aktifkan Auto-Sync di Pengaturan).
              </li>
              <li>
                <strong>Di HP/Laptop Owner:</strong> Buka <code className="font-mono text-foreground">liteflowpos.flowsstack.com</code>, masukkan Kode Lisensi yang sama, lalu hubungkan <strong>akun Google Drive yang sama</strong>.
              </li>
              <li>
                <strong>Pantau Omzet:</strong> Klik tombol <strong>Update Data dari Drive</strong> di atas — semua transaksi, stok, laba rugi &amp; absensi langsung muncul!
              </li>
            </ol>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

