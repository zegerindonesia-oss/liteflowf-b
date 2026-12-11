import { useEffect, useState } from 'react';
import { FlowLogo } from '@/components/flow/FlowLogo';
import heroImg from '@/assets/flow/hero-businesswoman-user.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  FileSpreadsheet,
  Lock,
  MessageCircle,
  Package,
  Printer,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';

const CHECKOUT_API_URL = import.meta.env.VITE_CHECKOUT_API_URL || '';

function useCountdown() {
  const [secs, setSecs] = useState(() => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    return Math.max(60, Math.floor((end.getTime() - now.getTime()) / 1000));
  });

  useEffect(() => {
    const t = setInterval(() => {
      setSecs((s) => (s > 1 ? s - 1 : 3600 * 6));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const h = String(Math.floor(secs / 3600)).padStart(2, '0');
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return { h, m, s };
}

export const LiteLanding = () => {
  const timer = useCountdown();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Flow F&B Lite — POS Kasir & ERP Offline Sekali Bayar Rp 199rb';
  }, []);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) {
      return toast.error('Nama, Email, dan No. WhatsApp wajib diisi');
    }

    if (CHECKOUT_API_URL) {
      setSubmitting(true);
      try {
        const res = await fetch(CHECKOUT_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            store_name: storeName.trim() || name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            amount: 199000,
          }),
        });
        const data = await res.json();
        if (data?.payment_url) {
          window.location.href = data.payment_url;
          return;
        }
        throw new Error(data?.error || 'Gagal membuat tagihan DOKU');
      } catch (err: any) {
        toast.error(err?.message || 'Gagal memproses pembayaran, dialihkan ke WhatsApp');
      } finally {
        setSubmitting(false);
      }
    }

    const waText = encodeURIComponent(
      `Halo Admin Flow F&B Lite, saya mau ambil Promo Rp 199.000 (Sekali Bayar).\nNama: ${name}\nUsaha: ${storeName || '-'}\nEmail Pengiriman Lisensi: ${email}\nNo WA: ${phone}`
    );
    window.open(`https://wa.me/6281359180156?text=${waText}`, '_blank');
  };

  const modules = [
    {
      icon: ShoppingCart,
      title: 'POS Kasir Offline Super Cepat',
      desc: 'Transaksi tetap jalan meski internet mati total. Cetak struk Bluetooth thermal, manajemen meja & QR, kas masuk/keluar, dan tutup shift.',
    },
    {
      icon: Package,
      title: 'Stok, Bahan Baku & Resep HPP',
      desc: 'Pantau stok produk, bahan baku, resep BOM otomatis terpotong setiap transaksi, hingga Kalkulator HPP & Menu Engineering.',
    },
    {
      icon: Receipt,
      title: 'Pembelian (PO) & Invoice',
      desc: 'Catat Purchase Order ke supplier, invoice pembelian/penjualan, dan jatuh tempo tagihan langsung dari satu aplikasi.',
    },
    {
      icon: Wallet,
      title: 'Keuangan & Akuntansi Lengkap',
      desc: 'Laporan Laba Rugi, Neraca, Arus Kas, Beban Operasional, Bagan Akun (COA), Jurnal Umum, hingga Buku Besar.',
    },
    {
      icon: Users,
      title: 'HRIS, Absensi Kamera & Payroll',
      desc: 'Karyawan absen selfie + PIN langsung di kasir, hitung keterlambatan otomatis sesuai jadwal, atur gaji, dan cetak slip gaji.',
    },
    {
      icon: Cloud,
      title: 'Backup Google Drive & Looker Studio',
      desc: 'Data aman di perangkat & Google Drive Anda sendiri. Owner tetap bisa pantau omzet online lewat Google Sheets & Looker Studio.',
    },
  ];

  const valueStack = [
    { item: 'Aplikasi Kasir POS Offline + Printer Thermal Bluetooth', val: 'Rp 3.500.000' },
    { item: 'Modul Inventory, Bahan Baku, Resep BOM & Kalkulator HPP', val: 'Rp 3.500.000' },
    { item: 'Modul Finance & Akuntansi (Laba Rugi, Neraca, Jurnal, PO/Invoice)', val: 'Rp 4.500.000' },
    { item: 'Modul HRIS (Absensi Foto Selfie, Jadwal, Potongan Telat & Slip Gaji)', val: 'Rp 3.000.000' },
    { item: 'Auto-Sync Google Drive + Export Excel + Panduan Looker Studio', val: 'Rp 2.000.000' },
    { item: 'Update Sistem Gratis via Over-The-Air (OTA)', val: 'Rp 1.500.000' },
  ];

  return (
    <div className="flow-site min-h-screen bg-background text-foreground">
      {/* Top Scarcity Bar */}
      <div className="bg-slate-950 text-white py-2.5 px-4 text-center text-xs md:text-sm font-semibold flex flex-wrap items-center justify-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-amber-300">
          <Clock className="h-4 w-4 animate-pulse" />
          PROMO HARI INI SAJA — DISKON 86% (SEKALI BAYAR SEUMUR HIDUP)
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono bg-red-600 px-3 py-0.5 rounded-full text-white font-extrabold">
          {timer.h} : {timer.m} : {timer.s}
        </span>
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur border-b">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <FlowLogo size="sm" />
          <div className="flex items-center gap-2 md:gap-3">
            <a href="/panduan" className="hidden sm:inline-flex text-xs font-semibold flow-muted hover:text-foreground">
              Panduan
            </a>
            <a href="/download" className="hidden sm:inline-flex text-xs font-semibold flow-muted hover:text-foreground">
              Download APK
            </a>
            <a href="/auth">
              <Button variant="outline" size="sm" className="rounded-xl">
                Login
              </Button>
            </a>
            <Button size="sm" onClick={() => setCheckoutOpen(true)} className="rounded-xl flow-btn font-bold">
              Beli Rp 199rb
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden flow-bg-red text-white">
        <div className="max-w-6xl mx-auto px-4 md:px-6 py-14 md:py-20 grid lg:grid-cols-[1.15fr_0.85fr] gap-10 items-center">
          <div className="space-y-6 relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur px-3.5 py-1.5 text-xs font-bold tracking-wider">
              <Sparkles className="h-3.5 w-3.5" /> BAYAR SEKALI, PAKAI SELAMANYA · TANPA LANGGANAN BULANAN
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold leading-[1.1] tracking-tight">
              POS Kasir + ERP + HRIS + Akuntansi Offline untuk Bisnis F&amp;B Anda.
            </h1>
            <p className="text-white/90 text-base md:text-lg max-w-xl leading-relaxed">
              Hemat hingga puluhan juta rupiah biaya langganan aplikasi kasir tiap tahun! Semua data tersimpan aman di HP/Tablet Anda, otomatis backup ke <strong>Google Drive</strong>, dan Owner tetap bisa pantau omzet online via <strong>Google Looker Studio</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => setCheckoutOpen(true)}
                className="h-14 px-7 rounded-2xl bg-white text-[#d91724] font-extrabold text-base shadow-2xl hover:bg-slate-50 transition flex items-center gap-2"
              >
                Ambil Promo Rp 199.000 <ArrowRight className="h-5 w-5" />
              </button>
              <div className="text-xs text-white/85">
                <div className="line-through opacity-75">Harga Normal Rp 1.499.000</div>
                <div className="font-bold text-amber-300">Langsung dapat APK + Kode Lisensi via Email</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 max-w-lg text-xs">
              <div className="rounded-2xl bg-white/10 border border-white/20 p-3">
                <div className="font-extrabold text-lg">Rp 0/bln</div>
                <div className="text-white/80">Tanpa iuran bulanan</div>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/20 p-3">
                <div className="font-extrabold text-lg">100%</div>
                <div className="text-white/80">Jalan tanpa internet</div>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/20 p-3">
                <div className="font-extrabold text-lg">5 Menit</div>
                <div className="text-white/80">Install &amp; siap jualan</div>
              </div>
            </div>
          </div>

          <div className="relative flex justify-center lg:justify-end">
            <img
              src={heroImg}
              alt="Flow F&B Lite Owner"
              className="w-full max-w-sm lg:max-w-md object-contain drop-shadow-2xl"
            />
          </div>
        </div>
      </section>

      {/* Pain Point Comparison */}
      <section className="py-16 px-4 md:px-6 bg-muted/30">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl md:text-4xl font-extrabold flow-ink">Kenapa Harus Pindah ke Flow F&amp;B Lite?</h2>
            <p className="text-sm flow-muted">
              Bandingkan biaya aplikasi kasir berlangganan dalam 5 tahun vs bayar sekali seumur hidup.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-3xl border bg-background p-6 space-y-4">
              <div className="text-sm font-bold text-destructive uppercase tracking-wider">Aplikasi Kasir Langganan</div>
              <div className="text-2xl font-extrabold">Rp 300rb – 500rb / bulan</div>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li>• 5 Tahun habis <strong>Rp 18 Juta – Rp 30 Juta</strong> (hangus kalau telat bayar)</li>
                <li>• Internet mati = kasir macet tidak bisa buka menu</li>
                <li>• Fitur HRIS, HPP, &amp; Akuntansi biasanya kena biaya add-on lagi</li>
                <li>• Data bisnis Anda bergantung pada server pihak ketiga</li>
              </ul>
            </div>

            <div className="rounded-3xl border-2 border-[#e11d2a] bg-background p-6 space-y-4 shadow-xl">
              <div className="text-sm font-bold text-[#e11d2a] uppercase tracking-wider">Flow F&amp;B Lite (Sekali Bayar)</div>
              <div className="text-2xl font-extrabold text-emerald-600">Rp 199.000 Sekali Seumur Hidup</div>
              <ul className="space-y-2.5 text-sm">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> Hemat puluhan juta — tidak ada tagihan bulanan/tahunan</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> 100% jalan offline di HP/Tablet Android Anda</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> Sudah lengkap: POS, Inventory, HPP, PO/Invoice, Akuntansi, HRIS &amp; Payroll</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> Auto-backup Google Drive &amp; pantau online via Looker Studio</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Modules Showcase */}
      <section className="py-16 px-4 md:px-6">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl md:text-4xl font-extrabold flow-ink">Modul Hulu ke Hilir dalam 1 Aplikasi</h2>
            <p className="text-sm flow-muted">
              Dirancang khusus untuk usaha F&amp;B, Cafe, Resto, Kedai Kopi, hingga UMKM Retail.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {modules.map((m) => (
              <div key={m.title} className="flow-card rounded-3xl p-6 space-y-3">
                <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <m.icon className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-lg flow-ink">{m.title}</h3>
                <p className="text-sm flow-muted leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Value Stack + Scarcity Pricing */}
      <section className="py-16 px-4 md:px-6 bg-slate-950 text-white">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/20 border border-red-500/40 text-red-300 px-3 py-1 text-xs font-bold">
              PENAWARAN SPESIAL HARI INI
            </span>
            <h2 className="text-2xl md:text-4xl font-extrabold">Total Manfaat Senilai Rp 18.000.000+</h2>
            <p className="text-sm text-slate-400">
              Jika Anda membangun sistem ERP + POS + HRIS + Akuntansi seperti ini dari nol, biayanya puluhan hingga ratusan juta rupiah.
            </p>
          </div>

          <div className="rounded-3xl bg-white/5 border border-white/10 p-6 md:p-8 space-y-4">
            <div className="space-y-3">
              {valueStack.map((v) => (
                <div key={v.item} className="flex items-center justify-between gap-4 border-b border-white/10 pb-3 text-sm">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    {v.item}
                  </span>
                  <span className="font-mono text-slate-400 shrink-0">{v.val}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 text-center space-y-4">
              <div className="text-sm text-slate-400">
                Total Nilai: <span className="line-through">Rp 18.000.000</span> · Harga Normal: <span className="line-through">Rp 1.499.000</span>
              </div>
              <div className="text-4xl md:text-5xl font-black text-emerald-400">
                Rp 199.000
              </div>
              <div className="text-xs text-amber-300 font-semibold flex items-center justify-center gap-2">
                <Clock className="h-4 w-4" />
                Berakhir dalam {timer.h} jam {timer.m} menit {timer.s} detik — Harga akan naik kembali!
              </div>

              <button
                onClick={() => setCheckoutOpen(true)}
                className="w-full h-14 rounded-2xl bg-gradient-to-r from-[#e11d2a] to-[#c8101c] hover:opacity-95 text-white font-extrabold text-lg shadow-2xl flex items-center justify-center gap-2 transition"
              >
                Beli Sekarang — Langsung Kirim ke Email <ArrowRight className="h-5 w-5" />
              </button>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400 pt-1">
                <span className="flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Pembayaran QRIS / VA Resmi DOKU</span>
                <span className="flex items-center gap-1"><Lock className="h-4 w-4 text-emerald-400" /> 1 Lisensi Permanen per Perangkat</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t text-center text-xs flow-muted space-y-2">
        <div className="flex flex-wrap justify-center gap-4">
          <a href="/download" className="hover:underline flex items-center gap-1"><Download className="h-3.5 w-3.5" /> Download APK</a>
          <a href="/panduan" className="hover:underline flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" /> Panduan Penggunaan</a>
          <a href="/auth" className="hover:underline flex items-center gap-1"><Store className="h-3.5 w-3.5" /> Login Aplikasi</a>
          <a href="https://wa.me/6281359180156" target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-1">
            <MessageCircle className="h-3.5 w-3.5 text-emerald-600" /> WA: 0813-5918-0156
          </a>
        </div>
        <div>© {new Date().getFullYear()} FlowF&amp;B Lite by Flowstack · Zeger.indonesia@gmail.com</div>
      </footer>

      {/* Checkout Modal */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">Beli Flow F&amp;B Lite — Rp 199.000</DialogTitle>
            <DialogDescription className="text-xs">
              Setelah pembayaran berhasil, Kode Lisensi &amp; Link Download APK otomatis dikirim ke email Anda.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCheckout} className="space-y-3.5">
            <div className="space-y-1">
              <Label className="text-xs">Nama Lengkap *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Budi Santoso" required className="rounded-xl" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Nama Usaha / Cafe / Toko</Label>
              <Input value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="Contoh: Kopi Nusantara" className="rounded-xl" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email Aktif (Untuk Terima Kode Lisensi) *</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="budi@gmail.com" required className="rounded-xl" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">No. WhatsApp *</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="081234567890" required className="rounded-xl" />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flow-btn w-full h-12 rounded-2xl font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {submitting ? 'Membuat Tagihan QRIS...' : 'Lanjut Pembayaran (Rp 199.000)'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LiteLanding;

