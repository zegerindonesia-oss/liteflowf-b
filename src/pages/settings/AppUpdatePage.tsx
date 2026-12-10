import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RefreshCw, Download, CheckCircle2, Smartphone, Settings2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  checkForOtaUpdate,
  downloadAndApplyOtaUpdate,
  getCurrentAppVersion,
  getOtaManifestUrl,
  OtaManifest,
  setOtaManifestUrl,
} from '@/lib/ota-update';
import { GoogleDriveSyncPanel } from '@/components/pos/GoogleDriveSyncPanel';

const AppUpdatePage = () => {
  const currentVersion = getCurrentAppVersion();
  const isNative = Capacitor.isNativePlatform();
  const [manifestUrl, setManifestUrl] = useState(getOtaManifestUrl());
  const [showConfig, setShowConfig] = useState(false);
  const [checking, setChecking] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [available, setAvailable] = useState<OtaManifest | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const handleCheck = async () => {
    setOtaManifestUrl(manifestUrl);
    setChecking(true);
    setStatusMsg('');
    const res = await checkForOtaUpdate(manifestUrl);
    setChecking(false);

    if (res.error) {
      setAvailable(null);
      setStatusMsg(res.error);
      toast.error(res.error);
      return;
    }

    if (res.hasUpdate && res.manifest) {
      setAvailable(res.manifest);
      setStatusMsg(`Tersedia versi baru v${res.manifest.version}`);
      toast.success(`Versi baru v${res.manifest.version} tersedia!`);
    } else {
      setAvailable(null);
      setStatusMsg(`Aplikasi sudah menggunakan versi terbaru (v${res.currentVersion})`);
      toast.success('Aplikasi sudah versi terbaru');
    }
  };

  const handleApply = async () => {
    if (!available) return;
    setUpdating(true);
    const res = await downloadAndApplyOtaUpdate(available);
    setUpdating(false);
    if (res.ok) toast.success(res.message);
    else toast.info(res.message);
  };

  return (
    <div className="container mx-auto max-w-4xl p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Update Aplikasi &amp; Sinkronisasi Data</h1>
        <p className="text-sm text-muted-foreground">
          Cek pembaruan aplikasi Over-The-Air (OTA) tanpa install ulang APK, serta backup &amp; sync Google Drive.
        </p>
      </div>

      {/* OTA Update Card */}
      <Card className="rounded-3xl">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base">Update Aplikasi (Over-The-Air)</CardTitle>
              <p className="text-xs text-muted-foreground">
                Versi terpasang: <strong>v{currentVersion}</strong> · Mode: {isNative ? 'Android APK' : 'Web Preview'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={handleCheck} disabled={checking || updating} className="rounded-xl">
              <RefreshCw className={`h-4 w-4 mr-1.5 ${checking ? 'animate-spin' : ''}`} />
              {checking ? 'Memeriksa...' : 'Cek Update'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="rounded-xl"
              onClick={() => setShowConfig((v) => !v)}
              title="Pengaturan Server Update"
            >
              <Settings2 className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {statusMsg && (
            <div className="rounded-2xl bg-muted/60 border px-4 py-3 text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {available && (
            <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-bold text-primary">
                  <Sparkles className="h-4 w-4" />
                  Versi Baru v{available.version}
                </div>
                {available.notes && <p className="text-xs text-muted-foreground">{available.notes}</p>}
                {available.releasedAt && (
                  <p className="text-[11px] text-muted-foreground">Dirilis: {available.releasedAt}</p>
                )}
              </div>
              <Button onClick={handleApply} disabled={updating} className="rounded-xl">
                <Download className="h-4 w-4 mr-1.5" />
                {updating ? 'Mengunduh & Memasang...' : 'Install Update Sekarang'}
              </Button>
            </div>
          )}

          {(showConfig || !manifestUrl) && (
            <div className="rounded-2xl bg-muted/40 border p-4 space-y-2">
              <Label className="text-xs">URL Manifest Update (version.json)</Label>
              <Input
                value={manifestUrl}
                onChange={(e) => setManifestUrl(e.target.value)}
                placeholder="https://update.domainanda.com/version.json"
                className="rounded-xl bg-background text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Tip Developer: isi <code>VITE_OTA_MANIFEST_URL</code> di file <code>.env</code> sebelum build APK. Data transaksi &amp; lisensi di perangkat tetap aman saat update OTA.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Google Drive, Looker Studio & Excel Sync */}
      <GoogleDriveSyncPanel />
    </div>
  );
};

export default AppUpdatePage;

