import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useMotionValue, useSpring } from 'framer-motion';
import {
  ArrowRight,
  ShoppingCart,
  Package,
  Gift,
  Check,
  X,
  Sparkles,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Store,
  Truck,
  Users,
  Cloud,
  Clock,
  ShieldCheck,
  Lock,
  Download,
  BookOpen,
  Calculator,
  Wallet,
} from 'lucide-react';
import { FlowShell, Reveal } from '@/components/flow/FlowChrome';
import { PRODUCTS, SOLUTIONS } from '@/lib/flow-content';
import heroWoman from '@/assets/flow/hero-businesswoman-user.png';
import featPos from '@/assets/flow/feat-pos-kasir.jpg';
import featBom from '@/assets/flow/feat-bahan-resep.jpg';
import featLoyalty from '@/assets/flow/feat-loyalty-crm.jpg';
import featBack from '@/assets/flow/feat-back-office.jpg';
import ecosystemDevices from '@/assets/flow/ecosystem-devices-v2.png.asset.json';
import featInvoice from '@/assets/flow/feat-invoice.jpg';
import featFinance from '@/assets/flow/feat-laporan-keuangan.jpg';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

const badges = [
  { icon: ShoppingCart, t: 'POS Kasir Offline', pos: 'top-[7%] -left-[5%]', d: 0 },
  { icon: Users, t: 'HRIS & Absen Selfie', pos: 'top-[2%] right-[1%]', d: 0.45 },
  { icon: Package, t: 'Resep & HPP', pos: 'top-[38%] -left-[10%]', d: 0.9 },
  { icon: Cloud, t: 'Sync Google Drive', pos: 'top-[32%] -right-[8%]', d: 1.35 },
  { icon: Gift, t: 'Loyalty & CRM', pos: 'bottom-[24%] -right-[7%]', d: 1.8 },
  { icon: Truck, t: 'PO & Invoice', pos: 'bottom-[12%] -left-[7%]', d: 2.25 },
  { icon: TrendingUp, t: 'Looker Studio', pos: 'bottom-[1%] right-[0%]', d: 2.7 },
];

const ticker = [
  'POS Touch Offline',
  'Cetak Struk Bluetooth',
  'Split Bill & Meja QR',
  'Resep BOM & HPP',
  'HRIS Absensi Kamera',
  'Slip Gaji Otomatis',
  'PO & Invoice',
  'Laba Rugi & Neraca',
  'Auto-Backup Google Drive',
  'Dashboard Looker Studio',
  'Export Excel 5 Sheet',
  'Sekali Bayar Rp 199rb',
];

const LITE_SLUGS = ['pos-kasir', 'back-office', 'bahan-resep', 'invoice', 'laporan-keuangan', 'loyalty-crm'];
const LITE_PRODUCTS = PRODUCTS.filter((p) => LITE_SLUGS.includes(p.slug));

const FEATURE_IMAGES: Record<string, string> = {
  'pos-kasir': featPos,
  'bahan-resep': featBom,
  'loyalty-crm': featLoyalty,
  'back-office': featBack,
  invoice: featInvoice,
  'laporan-keuangan': featFinance,
};

const TABS = [
  {
    k: 'Kasir & Operasional',
    items: [
      ['POS Kasir Touch', 'Transaksi cepat tanpa internet'],
      ['Manajemen Meja & QR', 'Denah meja & open bill'],
      ['Split Bill', 'Pisah tagihan per item / nominal'],
      ['Promo & Voucher', 'Diskon otomatis di kasir'],
      ['Cetak Thermal Bluetooth', 'Struk kasir, label & dapur'],
      ['Kas & Tutup Shift', 'Rekap X/Z & selisih laci'],
    ],
  },
  {
    k: 'Inventory & HPP',
    items: [
      ['Stok Produk Real-time', 'Terpotong otomatis saat jual'],
      ['Bahan Baku & WIP', 'Stok opname & mutasi bahan'],
      ['Resep BOM Otomatis', 'HPP terhitung per gram'],
      ['Kalkulator HPP', 'Analisa margin & menu engineering'],
      ['PO & Pembelian', 'Invoice supplier & jatuh tempo'],
      ['Waste Management', 'Catat bahan rusak / terbuang'],
    ],
  },
  {
    k: 'Finance & Akuntansi',
    items: [
      ['Laporan Laba Rugi', 'Otomatis dari transaksi & HPP'],
      ['Neraca & Arus Kas', 'Pantau kesehatan kas usaha'],
      ['Beban Operasional', 'Catat sewa, listrik & belanja'],
      ['Bagan Akun (COA)', 'Standar akuntansi rapi'],
      ['Jurnal Umum & Buku Besar', 'Debit & kredit seimbang'],
      ['Export Excel & PDF', 'Siap olah kapan saja'],
    ],
  },
  {
    k: 'HRIS, Drive & Looker',
    items: [
      ['Absensi Kamera Selfie', 'Anti titip absen + PIN kasir'],
      ['Jadwal & Toleransi Telat', 'Hitung keterlambatan otomatis'],
      ['Pengaturan Gaji & Lembur', 'Bulanan, harian, atau per jam'],
      ['Cetak Slip Gaji', 'Rekap absen langsung jadi gaji'],
      ['Sync Google Drive', 'Backup aman ke Drive sendiri'],
      ['Dashboard Looker Studio', 'Owner pantau omzet online'],
    ],
  },
];

const TRUSTED_BRANDS = [
  'Zeger Coffee',
  'Kedai Kopi Nusantara',
  'Sangu Coffee',
  'Bakmi Djawa Mbah',
  'Boba House ID',
  'Warung Sambal Kita',
  'Matcha Bar Studio',
  'Roti Bakar 88',
];

export const LiteLanding = () => {
  const timer = useCountdown();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroScroll } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const yImg = useTransform(heroScroll, [0, 1], [0, 140]);
  const yText = useTransform(heroScroll, [0, 1], [0, -60]);
  const yBlob = useTransform(heroScroll, [0, 1], [0, 220]);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [8, -8]), { stiffness: 120, damping: 20 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-10, 10]), { stiffness: 120, damping: 20 });

  const devRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: devScroll } = useScroll({ target: devRef, offset: ['start end', 'center center'] });
  const rotateX = useTransform(devScroll, [0, 1], [28, 0]);
  const scale = useTransform(devScroll, [0, 1], [0.82, 1]);

  const [tabIdx, setTabIdx] = useState(0);
  const [cfIdx, setCfIdx] = useState(0);
  const n = LITE_PRODUCTS.length;

  useEffect(() => {
    document.title = 'Flow F&B Lite — POS & ERP Offline Sekali Bayar Rp 199rb';
  }, []);

  useEffect(() => {
    const t = setInterval(() => setCfIdx((x) => (x + 1) % n), 4500);
    return () => clearInterval(t);
  }, [n]);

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

  return (
    <FlowShell>
      {/* Top Scarcity Bar */}
      <div className="bg-foreground text-background py-2.5 px-4 text-center text-xs md:text-sm font-semibold flex flex-wrap items-center justify-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-amber-300">
          <Clock className="h-4 w-4 animate-pulse" />
          PROMO HARI INI SAJA — DISKON 86% (SEKALI BAYAR SEUMUR HIDUP, TANPA LANGGANAN)
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono flow-bg-red px-3 py-0.5 rounded-full text-white font-extrabold">
          {timer.h} : {timer.m} : {timer.s}
        </span>
      </div>

      {/* Hero Section (Same Pro FlowF&B Motion & Tone) */}
      <section
        ref={heroRef}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width - 0.5);
          my.set((e.clientY - r.top) / r.height - 0.5);
        }}
        className="relative overflow-hidden flow-hero-glow pt-20 pb-16"
      >
        <motion.div
          style={{ y: yBlob }}
          className="absolute -right-40 -top-20 h-[640px] w-[640px] rounded-full flow-bg-red opacity-[0.08] blur-3xl"
        />
        <div className="max-w-7xl mx-auto px-5 grid lg:grid-cols-2 gap-10 items-center">
          <motion.div style={{ y: yText }}>
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full flow-soft px-4 py-1.5 text-sm font-semibold flow-red"
            >
              <Sparkles className="h-4 w-4" /> Flow F&amp;B Lite · Offline Lifetime Edition
            </motion.span>
            <h1 className="mt-6 text-5xl md:text-7xl font-extrabold leading-[0.98] tracking-tight flow-ink">
              {['POS & ERP F&B.', 'Bayar Sekali.', 'Pakai Selamanya.'].map((l, i) => (
                <motion.span
                  key={l}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + i * 0.12, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className={`block ${i === 2 ? 'flow-red' : ''}`}
                >
                  {l}
                </motion.span>
              ))}
            </h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-6 text-lg flow-muted max-w-xl"
            >
              Kasir POS, stok, resep HPP, PO &amp; invoice, akuntansi, hingga HRIS absensi kamera &amp; slip gaji — jalan 100% offline di perangkat Anda, auto-backup <strong>Google Drive</strong> &amp; pantau online via <strong>Looker Studio</strong>.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <button
                onClick={() => setCheckoutOpen(true)}
                className="flow-btn rounded-full px-7 py-4 font-bold flex items-center gap-2"
              >
                Ambil Promo Rp 199.000 <ArrowRight className="h-5 w-5" />
              </button>
              <Link to="/download" className="flow-btn-ghost rounded-full px-7 py-4 font-bold flex items-center gap-2">
                <Download className="h-4 w-4" /> Download APK
              </Link>
              <Link to="/auth" className="flow-btn-ghost rounded-full px-6 py-4 font-bold flex items-center gap-2">
                Login App
              </Link>
            </motion.div>
            <div className="mt-6 flex flex-wrap gap-5 text-xs flow-muted">
              {['Tanpa biaya bulanan', 'Harga normal Rp 1.499.000', 'Langsung kirim kode via Email'].map((t) => (
                <span key={t} className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-success" />
                  {t}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            style={{ y: yImg, rotateX: rx, rotateY: ry, transformPerspective: 1200 }}
            className="relative mx-auto w-full max-w-[540px] aspect-square"
          >
            <div className="absolute inset-[8%] rounded-full flow-hero-orb" />
            <img
              src={heroWoman}
              alt="Owner F&B menggunakan Flow F&B Lite di tablet"
              width={1024}
              height={1536}
              className="absolute inset-x-[-2%] bottom-[-4%] h-[108%] w-[104%] object-contain object-bottom drop-shadow-2xl"
            />
            {badges.map(({ icon: I, t, pos, d }) => (
              <motion.div
                key={t}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.8 + d * 0.2, type: 'spring' }}
                className={`absolute ${pos} flow-glass rounded-2xl px-3 py-2.5 flex items-center gap-2 flow-float`}
                style={{ animationDelay: `${d}s`, transform: 'translateZ(60px)' }}
              >
                <div className="h-8 w-8 rounded-xl flow-bg-red grid place-items-center">
                  <I className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold flow-ink whitespace-nowrap">{t}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>

        <Reveal className="max-w-4xl mx-auto px-5 mt-16">
          <div className="flow-glass rounded-3xl grid grid-cols-2 md:grid-cols-4 divide-x divide-border/60">
            {[
              ['Rp 0/bln', 'Tanpa langganan selamanya'],
              ['25+', 'Modul POS, ERP & HRIS'],
              ['100%', 'Jalan offline tanpa internet'],
              ['Rp 18 Jt+', 'Total manfaat & hemat biaya'],
            ].map(([a, b]) => (
              <div key={a} className="p-5 text-center">
                <div className="text-3xl font-extrabold flow-red">{a}</div>
                <div className="text-xs flow-muted mt-1">{b}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Marquee */}
      <div className="border-y border-border bg-background py-4 overflow-hidden">
        <div className="flow-marquee gap-10">
          {[...ticker, ...ticker].map((t, i) => (
            <span key={i} className="flex items-center gap-2 text-sm font-semibold flow-ink whitespace-nowrap px-5">
              <span className="h-1.5 w-1.5 rounded-full flow-bg-red" />
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* Trusted By Strip ("Dipercaya oleh") */}
      <section className="max-w-7xl mx-auto px-5 py-14">
        <Reveal className="text-center">
          <div className="text-xs font-bold tracking-[0.28em] flow-muted uppercase">
            DIPERCAYA OLEH RATUSAN OUTLET F&amp;B &amp; UMKM INDONESIA
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4 md:gap-7">
            {TRUSTED_BRANDS.map((brand) => (
              <span
                key={brand}
                className="rounded-2xl border border-border bg-background px-5 py-2.5 text-sm font-extrabold flow-ink opacity-80 hover:opacity-100 transition shadow-sm"
              >
                {brand}
              </span>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 4 Core Pillars */}
      <section className="max-w-7xl mx-auto px-5 py-16">
        <Reveal className="text-center">
          <div className="text-xs font-bold tracking-[0.3em] flow-red">LENGKAP HULU KE HILIR</div>
          <h2 className="mt-3 text-4xl md:text-5xl font-extrabold flow-ink">
            Semua fitur ERP mahal. <span className="flow-red">Tanpa biaya bulanan.</span>
          </h2>
        </Reveal>
        <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { i: Store, t: 'POS Kasir Offline', d: 'Transaksi cepat, meja QR, struk Bluetooth, & laporan shift.' },
            { i: Calculator, t: 'Inventory & HPP', d: 'Stok bahan baku, resep BOM, kalkulator HPP & PO supplier.' },
            { i: Wallet, t: 'Finance & HRIS', d: 'Laba rugi, jurnal akuntansi, absensi kamera & slip gaji.' },
            { i: Cloud, t: 'Drive & Looker', d: 'Auto-backup Google Drive & pantau omzet online gratis.' },
          ].map(({ i: I, t, d }, k) => (
            <Reveal key={t} delay={k * 0.08}>
              <motion.div
                whileHover={{ y: -8, rotateX: 6, rotateY: -6 }}
                style={{ transformPerspective: 900 }}
                className="flow-card rounded-3xl p-7 h-full"
              >
                <div className="h-14 w-14 rounded-2xl flow-bg-red grid place-items-center">
                  <I className="h-6 w-6" />
                </div>
                <div className="mt-6 text-xl font-extrabold flow-ink">{t}</div>
                <p className="mt-2 text-sm flow-muted">{d}</p>
              </motion.div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 3D Device Showcase */}
      <section ref={devRef} className="relative py-24 overflow-hidden flow-gray">
        <Reveal className="text-center max-w-3xl mx-auto px-5">
          <div className="text-xs font-bold tracking-[0.3em] flow-red">SATU PERANGKAT, KENDALI PENUH</div>
          <h2 className="mt-3 text-4xl md:text-5xl font-extrabold flow-ink">
            Kasir, Back Office &amp; Dashboard Owner — <span className="flow-red">selalu sinkron.</span>
          </h2>
        </Reveal>
        <div className="relative max-w-6xl mx-auto px-5 mt-14 pb-8" style={{ perspective: 1600 }}>
          <div className="absolute inset-x-[9%] bottom-2 h-20 rounded-[50%] bg-primary/10 blur-2xl" />
          <motion.img
            style={{ rotateX, scale }}
            src={ecosystemDevices.url}
            alt="Flow F&B Lite di Laptop, Tablet, dan HP"
            loading="lazy"
            className="origin-bottom relative z-10 w-full h-auto object-contain"
          />
        </div>
      </section>

      {/* 3D Coverflow Carousel */}
      <section className="py-24 overflow-hidden">
        <Reveal className="max-w-7xl mx-auto px-5">
          <div className="text-xs font-bold tracking-[0.3em] flow-red">SEMUA MODUL OFFLINE</div>
          <h2 className="mt-3 text-4xl md:text-5xl font-extrabold flow-ink max-w-2xl">
            Dari pesanan pertama sampai <span className="flow-red">laporan laba rugi &amp; slip gaji.</span>
          </h2>
        </Reveal>
        <div className="relative h-[460px] mt-14" style={{ perspective: 1400 }}>
          {LITE_PRODUCTS.map((p, k) => {
            let off = k - cfIdx;
            if (off > n / 2) off -= n;
            if (off < -n / 2) off += n;
            const abs = Math.abs(off);
            const I = p.icon;
            return (
              <motion.div
                key={p.slug}
                onClick={() => setCfIdx(k)}
                animate={{
                  x: `${off * 62}%`,
                  rotateY: off * -28,
                  scale: 1 - abs * 0.12,
                  opacity: abs > 2 ? 0 : 1 - abs * 0.3,
                  zIndex: 10 - abs,
                }}
                transition={{ type: 'spring', stiffness: 90, damping: 20 }}
                className="absolute left-1/2 top-0 -ml-[min(44vw,330px)] w-[min(88vw,660px)] cursor-pointer"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div className="flow-card rounded-[28px] overflow-hidden grid md:grid-cols-2 h-[420px]">
                  <div className="relative overflow-hidden">
                    <div className="absolute left-6 top-6 z-10 flex items-center gap-3 rounded-2xl bg-background/85 px-3 py-2 backdrop-blur-xl shadow-lg">
                      <I className="h-5 w-5 flow-red" />
                      <span className="text-sm font-extrabold flow-ink">{p.title}</span>
                    </div>
                    <motion.div whileHover={{ scale: 1.04 }} transition={{ duration: 0.5 }} className="absolute inset-0 overflow-hidden">
                      <img
                        src={FEATURE_IMAGES[p.slug] || featPos}
                        alt={p.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </motion.div>
                  </div>
                  <div className="p-7 flex flex-col">
                    <div className="h-11 w-11 rounded-xl flow-soft grid place-items-center">
                      <I className="h-5 w-5 flow-red" />
                    </div>
                    <div className="mt-4 text-xl font-extrabold flow-ink">{p.headline}</div>
                    <p className="mt-2 text-sm flow-muted">{p.desc}</p>
                    <ul className="mt-4 space-y-1.5 text-sm flow-ink">
                      {p.bullets.slice(0, 3).map((b) => (
                        <li key={b} className="flex gap-2">
                          <Check className="h-4 w-4 flow-red mt-0.5 shrink-0" />
                          {b}
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCheckoutOpen(true);
                      }}
                      className="mt-auto text-sm font-bold flow-red flex items-center gap-1"
                    >
                      Dapatkan Sekarang <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
        <div className="flex items-center justify-center gap-4 mt-6">
          <button
            onClick={() => setCfIdx((cfIdx - 1 + n) % n)}
            className="flow-btn-ghost h-11 w-11 rounded-full grid place-items-center"
            aria-label="Sebelumnya"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex gap-1.5">
            {LITE_PRODUCTS.map((_, k) => (
              <span key={k} className={`h-1.5 rounded-full transition-all ${k === cfIdx ? 'w-8 flow-bg-red' : 'w-1.5 bg-border'}`} />
            ))}
          </div>
          <button
            onClick={() => setCfIdx((cfIdx + 1) % n)}
            className="flow-btn-ghost h-11 w-11 rounded-full grid place-items-center"
            aria-label="Berikutnya"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </section>

      {/* Interactive Feature Tabs */}
      <section className="max-w-7xl mx-auto px-5 pb-24">
        <div className="flex flex-wrap gap-2 justify-center">
          {TABS.map((x, k) => (
            <button
              key={x.k}
              onClick={() => setTabIdx(k)}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${k === tabIdx ? 'flow-btn' : 'flow-btn-ghost'}`}
            >
              {x.k}
            </button>
          ))}
        </div>
        <motion.div
          key={tabIdx}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {TABS[tabIdx].items.map(([a, b], k) => (
            <motion.div
              key={a}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: k * 0.05 }}
              whileHover={{ y: -4 }}
              className="flow-card rounded-2xl p-5 flex items-center gap-4"
            >
              <div className="h-11 w-11 rounded-xl flow-soft grid place-items-center">
                <Check className="h-5 w-5 flow-red" />
              </div>
              <div>
                <div className="font-bold flow-ink">{a}</div>
                <div className="text-sm flow-muted">{b}</div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Industries */}
      <section className="max-w-7xl mx-auto px-5 pb-24">
        <Reveal className="text-center">
          <div className="text-xs font-bold tracking-[0.3em] flow-red">SOLUSI INDUSTRI</div>
          <h2 className="mt-3 text-4xl md:text-5xl font-extrabold flow-ink">
            Cocok untuk bisnis F&amp;B <span className="flow-red">apa pun.</span>
          </h2>
        </Reveal>
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SOLUTIONS.map(({ slug, icon: I, title, short }, k) => (
            <Reveal key={slug} delay={k * 0.05}>
              <div className="flow-card rounded-2xl p-6 flex gap-4 hover:-translate-y-1 transition-transform group">
                <div className="h-12 w-12 shrink-0 rounded-xl flow-bg-red grid place-items-center group-hover:scale-110 transition-transform">
                  <I className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-extrabold flow-ink">{title}</div>
                  <div className="text-sm flow-muted">{short}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Comparison Table */}
      <section className="max-w-4xl mx-auto px-5 pb-24">
        <Reveal className="text-center">
          <h2 className="text-4xl md:text-5xl font-extrabold flow-ink">
            Kenapa <span className="flow-red">Flow F&amp;B Lite?</span>
          </h2>
          <p className="mt-3 flow-muted">Dibanding POS berlangganan bulanan.</p>
        </Reveal>
        <Reveal className="mt-10 flow-card rounded-3xl overflow-hidden">
          <div className="grid grid-cols-[1fr_130px_130px] px-6 py-4 text-sm font-bold flow-gray">
            <span className="flow-ink">Fitur &amp; Keunggulan</span>
            <span className="text-center flow-red">Flow F&amp;B Lite</span>
            <span className="text-center flow-muted">POS Langganan</span>
          </div>
          {[
            'Bayar 1x Seumur Hidup (Tanpa Iuran Bulanan)',
            'Jalan 100% Offline Tanpa Internet',
            'Resep BOM & Kalkulator HPP Otomatis',
            'HRIS Absensi Kamera Selfie & Slip Gaji',
            'Laba Rugi, Neraca & Jurnal Akuntansi',
            'Auto-Backup Google Drive + Looker Studio',
          ].map((r) => (
            <div key={r} className="grid grid-cols-[1fr_130px_130px] px-6 py-3.5 border-t border-border text-sm items-center">
              <span className="flow-ink">{r}</span>
              <Check className="h-5 w-5 mx-auto text-success" />
              <X className="h-5 w-5 mx-auto flow-muted opacity-40" />
            </div>
          ))}
        </Reveal>
      </section>

      {/* Value Stack + Countdown Pricing Box */}
      <section className="max-w-5xl mx-auto px-5 pb-24">
        <div className="flow-dark-lux rounded-[36px] p-8 md:p-14 space-y-8">
          <div className="text-center space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-background/10 px-4 py-1.5 text-xs font-bold text-amber-300">
              <Clock className="h-4 w-4" /> PROMO HARI INI BERAKHIR DALAM {timer.h} : {timer.m} : {timer.s}
            </span>
            <h2 className="text-3xl md:text-5xl font-extrabold">
              Total Manfaat Senilai <span className="flow-red">Rp 18.000.000+</span>
            </h2>
            <p className="text-background/70 max-w-xl mx-auto text-sm">
              Hemat hingga ratusan juta rupiah biaya pengembangan sistem &amp; langganan SaaS selama bertahun-tahun.
            </p>
          </div>

          <div className="rounded-3xl bg-background/5 border border-background/10 p-6 space-y-3 text-sm">
            {[
              ['Aplikasi Kasir POS Offline + Printer Thermal Bluetooth', 'Rp 3.500.000'],
              ['Inventory, Bahan Baku, Resep BOM & Kalkulator HPP', 'Rp 3.500.000'],
              ['Finance & Akuntansi (Laba Rugi, Neraca, Jurnal, PO/Invoice)', 'Rp 4.500.000'],
              ['HRIS Lengkap (Absen Foto Selfie, Jadwal, Potongan Telat & Slip Gaji)', 'Rp 3.000.000'],
              ['Auto-Sync Google Drive + Export Excel + Dashboard Looker Studio', 'Rp 2.000.000'],
              ['Update Sistem Gratis Over-The-Air (OTA)', 'Rp 1.500.000'],
            ].map(([label, val]) => (
              <div key={label} className="flex items-center justify-between gap-4 border-b border-background/10 pb-2.5">
                <span className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success shrink-0" />
                  {label}
                </span>
                <span className="font-mono text-background/60 shrink-0">{val}</span>
              </div>
            ))}

            <div className="pt-5 text-center space-y-4">
              <div className="text-sm text-background/60">
                Harga Normal: <span className="line-through">Rp 1.499.000</span>
              </div>
              <div className="text-5xl font-black text-emerald-400">Rp 199.000</div>
              <p className="text-xs text-amber-300 font-semibold">
                Sekali Bayar Seumur Hidup · Langsung Dapat APK + Kode Lisensi via Email
              </p>
              <button
                onClick={() => setCheckoutOpen(true)}
                className="flow-btn w-full max-w-md mx-auto h-14 rounded-full font-extrabold text-base flex items-center justify-center gap-2"
              >
                Beli Sekarang — Rp 199.000 <ArrowRight className="h-5 w-5" />
              </button>
              <div className="flex flex-wrap justify-center gap-4 text-xs text-background/60">
                <span className="flex items-center gap-1"><ShieldCheck className="h-4 w-4 text-success" /> QRIS / VA Resmi DOKU</span>
                <span className="flex items-center gap-1"><Lock className="h-4 w-4 text-success" /> 1 Lisensi Permanen per Perangkat</span>
                <Link to="/panduan" className="flex items-center gap-1 hover:underline"><BookOpen className="h-4 w-4" /> Panduan</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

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
    </FlowShell>
  );
};

export default LiteLanding;
