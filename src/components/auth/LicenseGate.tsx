import { ReactNode, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { FlowLogo, FlowMark } from '@/components/flow/FlowLogo';
import heroImg from '@/assets/flow/hero-businesswoman-user.png';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChefHat,
  Copy,
  Gift,
  KeyRound,
  MessageCircle,
  Package,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { getStoredLicenseStatus, LicenseStatus, saveAndActivateLicense } from '@/lib/license';

export const LicenseGate = ({ children }: { children: ReactNode }) => {
  const [status, setStatus] = useState<LicenseStatus | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    getStoredLicenseStatus().then(setStatus);
  }, []);

  if (!status) {
    return (
      <div className="flow-site min-h-screen grid place-items-center flow-hero-glow">
        <div className="text-center">
          <FlowMark className="h-14 w-14 mx-auto animate-pulse" />
          <p className="mt-4 flow-muted font-semibold">Memeriksa lisensi perangkat...</p>
        </div>
      </div>
    );
  }

  if (status.valid) {
    return <>{children}</>;
  }

  const copyDeviceId = () => {
    navigator.clipboard.writeText(status.deviceId);
    setCopied(true);
    toast.success('Device ID disalin');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setChecking(true);
    const res = await saveAndActivateLicense(codeInput);
    setChecking(false);
    if (res.valid) {
      toast.success(`Lisensi aktif untuk ${res.payload?.n || 'Usaha Anda'}!`);
      setStatus(res);
    } else {
      toast.error(res.reason || 'Kode lisensi tidak valid');
    }
  };

  const waUrl = `https://wa.me/6281359180156?text=${encodeURIComponent(
    `Halo Admin Zeger, saya ingin aktivasi lisensi Flow F&B POS Offline.\nDevice ID saya: ${status.deviceId}`
  )}`;

  const features = [
    { i: ShoppingCart, t: 'POS Kasir', d: 'Cepat, offline-ready' },
    { i: ChefHat, t: 'Meja & QR', d: 'Dine-in & order' },
    { i: Package, t: 'Bahan & BOM', d: 'HPP otomatis' },
    { i: Gift, t: 'CRM & Loyalty', d: 'Poin & member' },
    { i: Receipt, t: 'PO & Invoice', d: 'Jatuh tempo terpantau' },
    { i: BarChart3, t: 'Keuangan', d: 'Laba rugi & Looker' },
  ];

  return (
    <div className="flow-site min-h-screen grid lg:grid-cols-[1.1fr_1fr]">
      {/* Left: Flow F&B Hero */}
      <aside className="relative hidden lg:block overflow-hidden flow-bg-red">
        <img
          src={heroImg}
          width={1024}
          height={1536}
          alt="Owner F&B menggunakan Flow F&B ERP"
          className="absolute right-[-6%] bottom-0 h-[92%] w-auto object-contain object-bottom drop-shadow-2xl"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/70 via-foreground/30 to-transparent" />
        <div className="relative z-10 flex h-full flex-col justify-between p-10 xl:p-14">
          <div className="inline-flex w-fit rounded-2xl bg-background/90 backdrop-blur px-4 py-2.5">
            <FlowLogo size="sm" />
          </div>
          <div className="space-y-6 text-background">
            <span className="inline-flex items-center gap-2 rounded-full bg-background/15 backdrop-blur px-3 py-1.5 text-xs font-bold tracking-wider">
              <Sparkles className="h-3.5 w-3.5" /> THE OPERATING SYSTEM FOR F&amp;B
            </span>
            <h1 className="text-4xl xl:text-5xl font-extrabold leading-[1.1] max-w-xl">
              Satu sistem untuk seluruh bisnis F&amp;B Anda.
            </h1>
            <p className="text-background/80 max-w-md">
              Dari kasir, gudang, resep HPP, sampai laporan keuangan — tersimpan aman di perangkat Anda dan tersinkron ke Google Drive.
            </p>
            <div className="grid grid-cols-2 xl:grid-cols-3 gap-3 max-w-2xl">
              {features.map(({ i: I, t, d }) => (
                <div key={t} className="rounded-2xl bg-background/10 backdrop-blur-md border border-background/20 p-3.5">
                  <I className="h-5 w-5 mb-2" />
                  <div className="text-sm font-bold">{t}</div>
                  <div className="text-xs text-background/70">{d}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Right: Activation Form */}
      <main className="relative flex flex-col flow-hero-glow">
        <div className="flex items-center justify-between p-6 lg:hidden">
          <FlowLogo size="sm" />
        </div>

        <div className="flex-1 grid place-items-center px-5 py-8">
          <div className="w-full max-w-md">
            <div className="hidden lg:block mb-8">
              <FlowLogo size="md" />
            </div>
            <h2 className="text-3xl font-extrabold flow-ink">
              {Capacitor.isNativePlatform() ? 'Aktivasi Lisensi Perangkat' : 'Masuk Backoffice Web Owner'}
            </h2>
            <p className="flow-muted mt-2">
              {Capacitor.isNativePlatform()
                ? '1 Perangkat = 1 Lisensi Permanen. Masukkan Kode Lisensi 10 karakter dari email Anda.'
                : 'Mode Hybrid Cloud: masukkan Kode Lisensi yang sama dengan APK Kasir Anda untuk memantau laporan & menarik data dari Google Drive.'}
            </p>

            <div className="flow-card rounded-[28px] p-6 sm:p-7 mt-7 space-y-5">
              {/* Device ID Box */}
              <div className="rounded-2xl bg-muted/50 border border-border p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold flow-muted">
                  <Smartphone className="h-3.5 w-3.5 text-primary" />
                  <span>Device ID Perangkat Ini</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <code className="text-base sm:text-lg font-mono font-extrabold flow-ink tracking-wider">
                    {status.deviceId}
                  </code>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={copyDeviceId}
                    className="rounded-xl shrink-0"
                  >
                    {copied ? <Check className="h-4 w-4 mr-1 text-emerald-600" /> : <Copy className="h-4 w-4 mr-1" />}
                    {copied ? 'Disalin' : 'Salin'}
                  </Button>
                </div>
              </div>

              {status.reason && status.reason !== 'Aplikasi belum diaktivasi' && (
                <div className="rounded-2xl bg-destructive/10 border border-destructive/30 px-4 py-3 text-xs font-medium text-destructive">
                  {status.reason}
                </div>
              )}

              <form onSubmit={handleActivate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="license-code" className="flow-ink font-semibold">
                    Kode Lisensi
                  </Label>
                  <div className="relative">
                    <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="license-code"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="Masukkan Kode Lisensi dari Email (misal: FLW9K2M4X8)"
                      className="h-12 rounded-2xl pl-11 bg-muted/40 border-border focus-visible:ring-primary font-mono text-xs"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={checking || !codeInput.trim()}
                  className="flow-btn w-full h-12 rounded-2xl font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {checking ? 'Memverifikasi...' : <>Aktifkan Sekarang <ArrowRight className="h-4 w-4" /></>}
                </button>
              </form>

              <div className="pt-2 border-t flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 flow-muted">
                  <ShieldCheck className="h-4 w-4 text-primary" /> Terkunci ke perangkat ini
                </span>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold flow-red hover:underline"
                >
                  <MessageCircle className="h-4 w-4" />
                  Minta Kode via WA
                </a>
              </div>
            </div>

            <p className="text-center text-xs flow-muted mt-6">
              Help &amp; Support:{' '}
              <a href="mailto:Zeger.indonesia@gmail.com" className="font-semibold flow-red hover:underline">
                Zeger.indonesia@gmail.com
              </a>{' '}
              · WA{' '}
              <a href="https://wa.me/6281359180156" target="_blank" rel="noreferrer" className="font-semibold flow-red hover:underline">
                0813-5918-0156
              </a>
            </p>
          </div>
        </div>

        <p className="text-center text-xs flow-muted pb-6">
          © {new Date().getFullYear()} FlowF&amp;B by Flowstack · Indonesia
        </p>
      </main>
    </div>
  );
};
