import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Store,
  Package,
  UserCog,
  ShoppingCart,
  Cloud,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

const TOUR_DONE_KEY = 'zeger_app_tour_done_v1';

const STEPS = [
  {
    icon: Store,
    title: '1. Profil Usaha & Cabang',
    desc: 'Pastikan nama usaha, alamat, dan pajak/service charge sudah sesuai. Anda dapat mengubahnya kapan saja di menu Settings → Profil Usaha atau Pengaturan POS Cabang.',
    route: '/settings/store-profile',
    cta: 'Buka Profil Usaha',
  },
  {
    icon: Package,
    title: '2. Tambah Produk, Bahan Baku & Resep',
    desc: 'Masukkan daftar menu jual di Data Master → Produk / Menu. Jika memakai resep/HPP otomatis, isi juga Bahan Baku & Resep serta Kalkulator HPP.',
    route: '/master/products',
    cta: 'Kelola Produk / Menu',
  },
  {
    icon: UserCog,
    title: '3. Buat Akun Kasir & PIN',
    desc: 'Di menu Settings → User Management, buat akun untuk kasir (Email, Password, dan PIN 4–6 angka). Kasir akan login dengan email & password tersebut untuk langsung masuk ke layar POS.',
    route: '/settings/users',
    cta: 'Buka User Management',
  },
  {
    icon: ShoppingCart,
    title: '4. Operasional Kasir POS & Printer',
    desc: 'Buka Kasir POS untuk mulai jualan, buka/tutup shift, dan cetak struk via Printer Thermal Bluetooth (pengaturan printer ada di Pengaturan POS).',
    route: '/pos',
    cta: 'Buka Kasir POS',
  },
  {
    icon: Cloud,
    title: '5. Backup Google Drive & Looker Studio',
    desc: 'Buka Settings → Update & Sinkronisasi untuk menghubungkan Google Drive (backup otomatis + Google Sheet laporan untuk Looker Studio), Export Excel (.xlsx), dan Cek Update aplikasi.',
    route: '/settings/app-update',
    cta: 'Buka Update & Sync',
  },
];

export function openAppTour() {
  window.dispatchEvent(new Event('zeger-open-app-tour'));
}

export const AppTourModal = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const handler = () => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener('zeger-open-app-tour', handler);
    return () => window.removeEventListener('zeger-open-app-tour', handler);
  }, []);

  const current = STEPS[step];
  const Icon = current.icon;

  const finish = () => {
    localStorage.setItem(TOUR_DONE_KEY, '1');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? finish() : setOpen(v))}>
      <DialogContent className="max-w-md rounded-3xl p-6 space-y-4">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5" /> Panduan Cepat ({step + 1}/{STEPS.length})
            </span>
          </div>
          <div className="pt-3 flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-lg">{current.title}</DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                Panduan penggunaan Flow F&amp;B POS Offline
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <p className="text-sm text-muted-foreground leading-relaxed">{current.desc}</p>

        <div className="flex gap-1.5 justify-center py-1">
          {STEPS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setStep(i)}
              className={`h-2 rounded-full transition-all ${i === step ? 'w-6 bg-primary' : 'w-2 bg-muted-foreground/30'}`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={() => {
              finish();
              navigate(current.route);
            }}
          >
            {current.cta}
          </Button>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <Button type="button" variant="ghost" size="sm" className="rounded-xl" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Kembali
              </Button>
            )}
            {step < STEPS.length - 1 ? (
              <Button type="button" size="sm" className="rounded-xl" onClick={() => setStep((s) => s + 1)}>
                Lanjut <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            ) : (
              <Button type="button" size="sm" className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white" onClick={finish}>
                <CheckCircle2 className="h-4 w-4 mr-1" /> Selesai
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

