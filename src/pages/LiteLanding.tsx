import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useTransform, useMotionValue, useSpring } from 'framer-motion';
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
  ChevronDown,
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
  Play,
  Menu,
  MonitorSmartphone,
} from 'lucide-react';
import { FlowFooter, Reveal } from '@/components/flow/FlowChrome';
import { FlowLogo } from '@/components/flow/FlowLogo';
import { MacBook, IPad } from '@/components/flow/Devices';
import { POSScreen } from '@/components/flow/Screens';
import { PRODUCTS, SOLUTIONS } from '@/lib/flow-content';
import heroWoman from '@/assets/flow/hero-businesswoman-user.png';
import demoDash from '@/assets/flow/demo-dashboard.jpg';
import demoCrm from '@/assets/flow/demo-crm.jpg';
import demoCfd from '@/assets/flow/demo-cfd.jpg';
import demoInvoice from '@/assets/flow/demo-invoice.jpg';
import featPos from '@/assets/flow/feat-pos-kasir.jpg';
import featBom from '@/assets/flow/feat-bahan-resep.jpg';
import featLoyalty from '@/assets/flow/feat-loyalty-crm.jpg';
import featBack from '@/assets/flow/feat-back-office.jpg';
import featInvoice from '@/assets/flow/feat-invoice.jpg';
import featFinance from '@/assets/flow/feat-laporan-keuangan.jpg';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

const CHECKOUT_API_URL =
  import.meta.env.VITE_CHECKOUT_API_URL ||
  'https://kfdnckvfcrxsarnjirhs.supabase.co/functions/v1/doku-create-checkout';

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
  { icon: MonitorSmartphone, t: 'Display Pelanggan 3D', pos: 'top-[2%] right-[1%]', d: 0.45 },
  { icon: Package, t: 'Resep & HPP', pos: 'top-[38%] -left-[10%]', d: 0.9 },
  { icon: Cloud, t: 'Sync Google Drive', pos: 'top-[32%] -right-[8%]', d: 1.35 },
  { icon: Gift, t: 'CRM & Meta Ads CSV', pos: 'bottom-[24%] -right-[7%]', d: 1.8 },
  { icon: Users, t: 'HRIS & Absen Selfie', pos: 'bottom-[12%] -left-[7%]', d: 2.25 },
  { icon: TrendingUp, t: 'Looker Studio', pos: 'bottom-[1%] right-[0%]', d: 2.7 },
];

const ticker = [
  'POS Touch Offline',
  'Customer-Facing Display 3D',
  'CRM Segmentasi & Meta Ads CSV',
  'Loyalty Poin & PIN Owner',
  'Promo, Bundling & Voucher POS',
  'Cetak Struk Bluetooth',
  'Split Bill & Meja QR',
  'Resep BOM & HPP',
  'HRIS Absensi Kamera',
  'Slip Gaji Otomatis',
  'PO & Invoice',
  'Laba Rugi & Neraca',
  'Auto-Backup Google Drive',
  'Dashboard Looker Studio',
  'Sekali Bayar Rp 199rb',
];

const LITE_SLUGS = ['pos-kasir', 'back-office', 'bahan-resep', 'invoice', 'laporan-keuangan', 'loyalty-crm'];
const EXTRA_LITE_MODULES = [
  {
    slug: 'customer-display',
    icon: MonitorSmartphone,
    title: 'Display Pelanggan 3D',
    short: 'Layar pelanggan Apple 3D & promo upsell real-time offline',
    headline: 'Layar kedua pelanggan real-time tanpa internet.',
    desc: 'Tampilkan rincian pesanan, poin member, diskon, dan slide promo upselling secara live di layar kedua (dual-screen / tablet) dengan desain Liquid Glass 3D.',
    bullets: [
      'Mirror pesanan & total otomatis (<10 ms) 100% offline',
      'Slide promo gambar/video untuk upselling di meja kasir',
      'Pilih layout Kiri, Kanan, atau Atas + teks berjalan',
    ],
  },
  {
    slug: 'hris-sdm',
    icon: Users,
    title: 'HRIS & Slip Gaji',
    short: 'Absensi foto selfie di kasir hingga slip gaji otomatis',
    headline: 'Absensi anti titip absen, langsung jadi slip gaji.',
    desc: 'Karyawan absen masuk/pulang langsung dari perangkat kasir lengkap dengan foto selfie & jam akurat, lalu rekap telat, lembur, hingga slip gaji otomatis.',
    bullets: [
      'Absensi kamera selfie + PIN kasir anti kecurangan',
      'Hitung keterlambatan, jadwal shift & lembur otomatis',
      'Cetak slip gaji 1-klik (bulanan, harian, atau per jam)',
    ],
  },
];
const LITE_PRODUCTS = [
  ...PRODUCTS.filter((p) => LITE_SLUGS.includes(p.slug)).map((p) =>
    p.slug === 'loyalty-crm'
      ? {
          ...p,
          title: 'CRM & Marketing Pro',
          short: 'Segmentasi VIP, Loyalty Poin, Meta Ads CSV & WA Blast',
          headline: 'Bikin pelanggan balik lagi — lengkap setara ERP mahal.',
          desc: 'Kelola database pelanggan, segmentasi otomatis (VIP/Loyal/At Risk), analitik kelengkapan profil, promo/bundling/voucher, hingga export CSV Meta Ads.',
          bullets: [
            'Segmentasi VIP/Loyal/At Risk + pengingat ulang tahun WA',
            'Adjustment poin terproteksi PIN Owner + audit riwayat',
            'Export Bulk CSV Meta Ads + Promo, Bundling & Voucher POS',
          ],
        }
      : p
  ),
  ...EXTRA_LITE_MODULES,
];
const LITE_SOLUTIONS = SOLUTIONS.filter((s) => !s.slug.includes('mobile') && !s.title.toLowerCase().includes('rider'));
const DASH_SCREENS = [
  { label: 'Sales Report', img: demoDash },
  { label: 'CRM & Marketing', img: demoCrm },
  { label: 'Display Pelanggan 3D', img: demoCfd },
  { label: 'PO & Invoice', img: demoInvoice },
  { label: 'Inventory & HPP', img: featBom },
];

const FEATURE_IMAGES: Record<string, string> = {
  'pos-kasir': featPos,
  'customer-display': demoCfd,
  'bahan-resep': featBom,
  'loyalty-crm': demoCrm,
  'back-office': featBack,
  'hris-sdm': featBack,
  invoice: featInvoice,
  'laporan-keuangan': featFinance,
};

const TABS = [
  {
    k: 'Kasir & Display 3D',
    items: [
      ['POS Kasir Touch Offline', 'Transaksi cepat tanpa internet'],
      ['Customer-Facing Display 3D', 'Layar pelanggan real-time + jadwal slide promo'],
      ['Kitchen Display System (KDS)', 'Antrean dapur/barista real-time + recall tiket'],
      ['Split Bill', 'Pisah tagihan per item / nominal'],
      ['Cetak Thermal Bluetooth', 'Struk kasir, label & dapur'],
      ['Kas & Laporan Shift', 'Rekap X/Z, kas masuk/keluar & selisih laci'],
    ],
  },
  {
    k: 'CRM & Marketing',
    items: [
      ['Segmentasi Pelanggan Otomatis', 'VIP, Loyal, At Risk, Dormant & New'],
      ['Analitik Profil & Drill-Down', 'Klik grafik langsung saring data member'],
      ['Export Bulk CSV Meta Ads', 'Siap upload Custom Audience iklan FB/IG'],
      ['Loyalty Poin & PIN Owner', 'Tier member, reward & adjustment PIN Owner'],
      ['Promo, Bundling & Voucher', 'Diskon otomatis, paket combo & kupon POS'],
      ['WA Blast & Thank-You Auto', 'Kirim promo & ucapan ultah 1-klik WA'],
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

const DEMO_VIDEOS = [
  {
    id: 'video-1-overview',
    badge: 'Video 1 · Hero & Overview',
    title: 'Alur Lengkap Flow F&B Lite (Aktivasi → Kasir → Owner)',
    pageHint: 'Halaman: Aktivasi Lisensi & Setup Usaha',
    duration: '01:30',
    thumb: demoDash,
    driveUrl: '', // Tempel link Google Drive preview Video 1 di sini
  },
  {
    id: 'video-2-pos',
    badge: 'Video 2 · Halaman Kasir POS',
    title: 'Transaksi Kasir Cepat, Meja QR & Struk Bluetooth Offline',
    pageHint: 'Halaman: POS Kasir (/pos)',
    duration: '01:45',
    thumb: featPos,
    driveUrl: '', // Tempel link Google Drive preview Video 2 di sini
  },
  {
    id: 'video-3-inventory',
    badge: 'Video 3 · Halaman Inventory & BOM',
    title: 'Stok Bahan Baku & Resep Otomatis Terpotong + HPP',
    pageHint: 'Halaman: Inventory & Resep BOM',
    duration: '01:50',
    thumb: featBom,
    driveUrl: '', // Tempel link Google Drive preview Video 3 di sini
  },
  {
    id: 'video-4-finance',
    badge: 'Video 4 · Halaman Finance & Laporan Shift',
    title: 'Laporan Shift, PO Supplier, Jatuh Tempo & Laba Rugi',
    pageHint: 'Halaman: Laporan Shift & Akuntansi',
    duration: '02:05',
    thumb: featFinance,
    driveUrl: '', // Tempel link Google Drive preview Video 4 di sini
  },
  {
    id: 'video-5-hris-crm',
    badge: 'Video 5 · Halaman HRIS & CRM',
    title: 'Absensi Foto Selfie, Slip Gaji & CRM Loyalty Pelanggan',
    pageHint: 'Halaman: Absensi Kasir, HRIS & CRM Marketing',
    duration: '02:10',
    thumb: demoCrm,
    driveUrl: '', // Tempel link Google Drive preview Video 5 di sini
  },
  {
    id: 'video-6-hybrid',
    badge: 'Video 6 · Halaman Hybrid Google Drive',
    title: 'Sync 1-Klik Google Drive ke Web Owner & Looker Studio',
    pageHint: 'Halaman: Header Sync Drive & Web Backoffice',
    duration: '01:55',
    thumb: demoInvoice,
    driveUrl: '', // Tempel link Google Drive preview Video 6 di sini
  },
];

const PAIN_POINTS = [
  {
    t: 'Iuran kasir bulanan bikin boncos',
    d: 'Baru merintis atau omzet lagi sepi, tapi tiap bulan tetap wajib bayar langganan Rp 200rb–500rb cuma buat pakai kasir.',
  },
  {
    t: 'Internet mati, kasir ikut lumpuh',
    d: 'Pelanggan antre panjang, sistem cloud muter terus karena sinyal lemot. Akhirnya balik catat manual di kertas.',
  },
  {
    t: 'Stok & HPP nggak pernah ketahuan',
    d: 'Outlet kelihatan ramai, tapi uangnya nggak jelas ke mana karena bahan baku bocor dan HPP resep tidak terhitung.',
  },
  {
    t: 'Titip absen & rekap gaji makan waktu',
    d: 'Akhir bulan masih pusing hitung keterlambatan, lembur, dan buat slip gaji karyawan satu per satu di Excel.',
  },
];

const FAQS = [
  {
    q: 'Apakah benar cukup bayar 1x Rp 199.000 tanpa biaya bulanan selamanya?',
    a: 'Benar 100%. Anda cukup bayar Rp 199.000 sekali saja untuk 1 perangkat Android kasir + akses Web Owner Viewer. Tidak ada biaya berlangganan bulanan atau tahunan.',
  },
  {
    q: 'Kalau internet atau Wi-Fi di outlet mati, apakah kasir tetap bisa jualan?',
    a: 'Tetap jalan 100%! Semua menu, harga, stok, transaksi, hingga cetak struk thermal Bluetooth tersimpan lokal di perangkat Anda (offline-first).',
  },
  {
    q: 'Bagaimana cara Owner memantau omzet dari rumah jika aplikasinya offline?',
    a: 'Pakai fitur Hybrid Sync Google Drive! Kasir cukup klik "Kirim Data ke Drive" saat ada koneksi, lalu Owner buka liteflowpos.flowsstack.com dari laptop/HP dan klik "Update Data dari Drive" — seluruh laporan langsung muncul gratis di Google Drive Anda.',
  },
  {
    q: 'Bagaimana cara mendapatkan APK dan Kode Lisensi setelah membayar?',
    a: 'Setelah pembayaran QRIS/VA di DOKU berhasil, sistem otomatis mengirimkan email berisi Kode Lisensi 10 karakter, link download APK Android, dan panduan lengkap ke email Anda dalam hitungan detik.',
  },
  {
    q: 'Bagaimana jika nanti usaha saya berkembang menjadi banyak cabang?',
    a: 'Flow F&B Lite dirancang optimal untuk 1 outlet (1 kasir + 1 backoffice). Jika nanti Anda buka banyak cabang dan butuh pemantauan multi-cabang real-time, Anda bisa upgrade kapan saja ke Flow F&B Pro.',
  },
];

const RECENT_BUYERS = [
  { initials: 'GU', name: 'Gunawan', city: 'Pangkalpinang' },
  { initials: 'RA', name: 'Ratna', city: 'Bandung' },
  { initials: 'DI', name: 'Dimas', city: 'Surabaya' },
  { initials: 'AN', name: 'Andika', city: 'Yogyakarta' },
  { initials: 'SA', name: 'Sari', city: 'Makassar' },
  { initials: 'FE', name: 'Feri', city: 'Medan' },
];

export const LiteLanding = () => {
  const timer = useCountdown();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [navMenu, setNavMenu] = useState<string | null>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeVideo, setActiveVideo] = useState<typeof DEMO_VIDEOS[0] | null>(null);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);

  const [buyerIdx, setBuyerIdx] = useState(0);
  const [showNotif, setShowNotif] = useState(true);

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
  const rotateX = useTransform(devScroll, [0, 1], [24, 0]);
  const scale = useTransform(devScroll, [0, 1], [0.86, 1]);

  const [tabIdx, setTabIdx] = useState(0);
  const [cfIdx, setCfIdx] = useState(0);
  const [dashIdx, setDashIdx] = useState(0);
  const n = LITE_PRODUCTS.length;

  useEffect(() => {
    const t = setInterval(() => setDashIdx((d) => (d + 1) % DASH_SCREENS.length), 3500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    document.title = 'Flow F&B Lite — POS & ERP Offline Sekali Bayar Rp 199rb';
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'done') {
      toast.success('Terima kasih! Jika pembayaran sudah lunas, Kode Lisensi & Link Download APK otomatis dikirim ke email Anda (cek Inbox/Spam).', {
        duration: 8000,
      });
      window.history.replaceState({}, '', '/landing');
    }
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setCfIdx((x) => (x + 1) % n), 4500);
    return () => clearInterval(t);
  }, [n]);

  useEffect(() => {
    const t = setInterval(() => {
      setBuyerIdx((i) => (i + 1) % RECENT_BUYERS.length);
    }, 7000);
    return () => clearInterval(t);
  }, []);

  const scrollTo = (id: string) => {
    setNavMenu(null);
    setMobileNav(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const openWhatsappFallback = () => {
    const waText = encodeURIComponent(
      `Halo Admin Flow F&B Lite, saya mau ambil Promo Rp 199.000 (Sekali Bayar).\nNama: ${name}\nUsaha: ${storeName || '-'}\nEmail Pengiriman Lisensi: ${email}\nNo WA: ${phone}`
    );
    window.open(`https://wa.me/6281359180156?text=${waText}`, '_blank');
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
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
            phone: phone.trim().replace(/\D/g, '') || phone.trim(),
            amount: 199000,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.payment_url) {
          window.location.href = data.payment_url;
          return;
        }
        const detail =
          data?.error ||
          data?.message ||
          data?.raw?.error?.message ||
          `HTTP ${res.status} — Gagal membuat tagihan DOKU`;
        throw new Error(detail);
      } catch (err: any) {
        const msg = err?.message || 'Gagal menghubungi server pembayaran DOKU';
        setCheckoutError(msg);
        toast.error(msg);
        return;
      } finally {
        setSubmitting(false);
      }
    }

    openWhatsappFallback();
  };

  const buyer = RECENT_BUYERS[buyerIdx];

  return (
    <div className="flow-site min-h-screen bg-background">
      {/* Pro-Style Glass Navbar with Flow F&B Lite Badge */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all ${
          scrolled ? 'bg-background/80 backdrop-blur-xl border-b border-border/60' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 h-[72px] flex items-center justify-between">
          <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <FlowLogo size="sm" badge="Lite" />
          </a>

          <nav className="hidden lg:flex items-center gap-1 text-sm font-semibold flow-ink">
            <div className="relative" onMouseEnter={() => setNavMenu('produk')} onMouseLeave={() => setNavMenu(null)}>
              <button
                onClick={() => scrollTo('modul')}
                className="px-4 py-2 rounded-full hover:bg-muted flex items-center gap-1"
              >
                Produk <ChevronDown className={`h-4 w-4 transition-transform ${navMenu === 'produk' ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {navMenu === 'produk' && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.18 }}
                    className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-[640px]"
                  >
                    <div className="flow-glass rounded-3xl p-3 grid grid-cols-2 gap-1">
                      {LITE_PRODUCTS.map(({ slug, icon: I, title, short }) => (
                        <button
                          key={slug}
                          onClick={() => scrollTo('modul')}
                          className="text-left flex gap-3 rounded-2xl p-3 hover:bg-background transition-colors group"
                        >
                          <div className="h-10 w-10 shrink-0 rounded-xl flow-soft grid place-items-center group-hover:scale-110 transition-transform">
                            <I className="h-5 w-5 flow-red" />
                          </div>
                          <div>
                            <div className="text-sm font-bold flow-ink">{title}</div>
                            <div className="text-xs flow-muted">{short}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button onClick={() => scrollTo('industri')} className="px-4 py-2 rounded-full hover:bg-muted">
              Solusi
            </button>
            <button onClick={() => scrollTo('demo-video')} className="px-4 py-2 rounded-full hover:bg-muted">
              Demo Video
            </button>
            <button onClick={() => scrollTo('harga')} className="px-4 py-2 rounded-full hover:bg-muted">
              Harga
            </button>
            <Link to="/panduan" className="px-4 py-2 rounded-full hover:bg-muted">
              Panduan
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/auth" className="hidden sm:block text-sm font-semibold flow-ink px-3">
              Masuk
            </Link>
            <button
              onClick={() => scrollTo('harga')}
              className="flow-btn rounded-full px-5 py-2.5 text-sm font-bold flex items-center gap-1.5"
            >
              Beli Sekarang <ArrowRight className="h-4 w-4" />
            </button>
            <button className="lg:hidden p-2" onClick={() => setMobileNav(!mobileNav)} aria-label="Menu">
              {mobileNav ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {mobileNav && (
          <div className="lg:hidden bg-background border-t border-border p-5 space-y-3">
            <button onClick={() => scrollTo('modul')} className="block w-full text-left py-1.5 text-sm font-semibold flow-ink">
              Produk &amp; Modul
            </button>
            <button onClick={() => scrollTo('demo-video')} className="block w-full text-left py-1.5 text-sm font-semibold flow-ink">
              Demo Video
            </button>
            <button onClick={() => scrollTo('industri')} className="block w-full text-left py-1.5 text-sm font-semibold flow-ink">
              Solusi Bisnis
            </button>
            <button onClick={() => scrollTo('harga')} className="block w-full text-left py-1.5 text-sm font-semibold flow-ink">
              Harga Promo Rp 199rb
            </button>
            <Link to="/panduan" onClick={() => setMobileNav(false)} className="block py-1.5 text-sm font-semibold flow-ink">
              Panduan
            </Link>
            <Link to="/auth" onClick={() => setMobileNav(false)} className="block py-1.5 text-sm font-semibold flow-ink">
              Masuk
            </Link>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section (Same Pro FlowF&B Motion & Tone) */}
        <section
          ref={heroRef}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            mx.set((e.clientX - r.left) / r.width - 0.5);
            my.set((e.clientY - r.top) / r.height - 0.5);
          }}
          className="relative overflow-hidden flow-hero-glow pt-28 pb-16"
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
                Kasir POS, <strong>Display Pelanggan 3D</strong>, <strong>CRM &amp; Marketing</strong> (Loyalty + Meta Ads CSV), stok &amp; resep HPP, akuntansi, hingga HRIS absensi selfie &amp; slip gaji — jalan 100% offline di perangkat Anda, auto-backup <strong>Google Drive</strong> &amp; pantau online via <strong>Looker Studio</strong>.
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
                  Ambil Promo Sekarang <ArrowRight className="h-5 w-5" />
                </button>
                <button
                  onClick={() => scrollTo('demo-video')}
                  className="flow-btn-ghost rounded-full px-7 py-4 font-bold flex items-center gap-2"
                >
                  <Play className="h-4 w-4" /> Lihat Demo
                </button>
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
                ['30+', 'Modul POS, ERP, CRM & HRIS'],
                ['100%', 'Jalan offline tanpa internet'],
                ['Rp 29,5 Jt+', 'Total manfaat & hemat biaya'],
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

        {/* Trusted By Strip */}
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

        {/* Fakta Pahit — Pain Agitation (Automotion-style Conversion Flow) */}
        <section id="cara-kerja" className="max-w-7xl mx-auto px-5 py-14">
          <div className="flow-dark-lux rounded-[32px] p-7 md:p-12 space-y-8">
            <Reveal className="max-w-3xl">
              <div className="text-xs font-bold tracking-[0.28em] text-red-400 uppercase">FAKTA PAHIT</div>
              <h2 className="mt-2 text-3xl md:text-5xl font-extrabold leading-tight">
                Usaha F&amp;B ramai tiap hari. <span className="text-red-400">Tapi untungnya sering nggak kelihatan.</span>
              </h2>
              <p className="mt-3 text-sm md:text-base text-white/75 max-w-2xl">
                Banyak pemilik cafe &amp; resto rajin jualan, tapi bocor di sistem kasir yang mahal, stok tidak terkontrol, dan laporan keuangan yang berantakan.
              </p>
            </Reveal>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PAIN_POINTS.map((p, idx) => (
                <Reveal key={p.t} delay={idx * 0.06}>
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-md p-5 h-full space-y-2">
                    <div className="h-8 w-8 rounded-xl bg-red-500/20 text-red-300 font-black text-xs grid place-items-center">
                      0{idx + 1}
                    </div>
                    <div className="font-extrabold text-base text-white">{p.t}</div>
                    <p className="text-xs text-white/70 leading-relaxed">{p.d}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            <div className="rounded-2xl bg-gradient-to-r from-red-600/25 via-red-500/15 to-transparent border border-red-400/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-sm md:text-base font-semibold text-white">
                Bagaimana kalau semua masalah itu selesai dalam <span className="text-red-300 font-extrabold">1 aplikasi</span>, cukup bayar <span className="text-emerald-300 font-extrabold">1x seumur hidup</span>?
              </div>
              <button
                type="button"
                onClick={() => scrollTo('demo-video')}
                className="flow-btn shrink-0 rounded-full px-5 py-2.5 text-xs font-bold inline-flex items-center gap-1.5"
              >
                Lihat Cara Kerjanya <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Cara Kerja 4 Langkah */}
        <section className="max-w-7xl mx-auto px-5 py-10">
          <Reveal className="text-center max-w-2xl mx-auto">
            <div className="text-xs font-bold tracking-[0.3em] flow-red">CARA KERJA</div>
            <h2 className="mt-2 text-3xl md:text-4xl font-extrabold flow-ink">
              Dari beli sampai siap jualan dalam <span className="flow-red">5 menit.</span>
            </h2>
          </Reveal>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['1', 'Beli & Aktivasi Instan', 'Bayar Rp 199rb via QRIS/VA → langsung terima APK & Kode Lisensi otomatis di email Anda.'],
              ['2', 'Jualan Offline di Kasir', 'Input pesanan, split bill, meja QR & cetak struk Bluetooth tetap lancar meski internet mati.'],
              ['3', 'Stok, HPP & HRIS Otomatis', 'Bahan baku terpotong otomatis per resep, kasir absen selfie, dan laba rugi langsung terhitung.'],
              ['4', 'Sync Drive ke Web Owner', 'Klik Sync Google Drive 1x → Owner bisa pantau omzet & laporan dari laptop/HP di mana saja.'],
            ].map(([no, t, d], idx) => (
              <Reveal key={no} delay={idx * 0.06}>
                <div className="flow-glass rounded-3xl p-6 h-full space-y-2.5">
                  <div className="inline-flex h-9 w-9 rounded-xl flow-bg-red font-black text-sm items-center justify-center">
                    {no}
                  </div>
                  <div className="font-extrabold text-base flow-ink">{t}</div>
                  <p className="text-xs flow-muted leading-relaxed">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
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

        {/* 3D Device Showcase (Real Dashboard Screenshots inside MacBook + iPad POS) */}
        <section ref={devRef} className="relative py-24 overflow-hidden flow-gray">
          <Reveal className="text-center max-w-3xl mx-auto px-5">
            <div className="text-xs font-bold tracking-[0.3em] flow-red">SATU PERANGKAT, KENDALI PENUH</div>
            <h2 className="mt-3 text-4xl md:text-5xl font-extrabold flow-ink">
              Kasir, Back Office &amp; Dashboard Owner — <span className="flow-red">selalu sinkron.</span>
            </h2>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {DASH_SCREENS.map((s, idx) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setDashIdx(idx)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    dashIdx === idx ? 'flow-btn' : 'flow-btn-ghost'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </Reveal>
          <motion.div
            style={{ rotateX, scale, transformPerspective: 1600 }}
            className="relative max-w-6xl mx-auto px-5 mt-10 grid lg:grid-cols-[1.3fr_0.9fr] gap-8 items-end"
          >
            <div className="w-full">
              <MacBook>
                <AnimatePresence mode="wait">
                  <motion.img
                    key={DASH_SCREENS[dashIdx].label}
                    src={DASH_SCREENS[dashIdx].img}
                    alt={DASH_SCREENS[dashIdx].label}
                    initial={{ opacity: 0, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="h-full w-full object-cover object-top"
                  />
                </AnimatePresence>
              </MacBook>
            </div>
            <div className="w-full max-w-md mx-auto">
              <IPad>
                <POSScreen />
              </IPad>
            </div>
          </motion.div>
        </section>

        {/* Demo Aplikasi — Lihat Lebih Dekat (Apple-Style Floating Glass Video Placeholders) */}
        <section id="demo-video" className="max-w-7xl mx-auto px-5 py-24">
          <Reveal className="text-center max-w-2xl mx-auto">
            <div className="text-xs font-bold tracking-[0.3em] flow-red">DEMO APLIKASI</div>
            <h2 className="mt-3 text-4xl md:text-5xl font-extrabold flow-ink">
              Lihat lebih dekat <span className="flow-red">cara kerjanya.</span>
            </h2>
            <p className="mt-3 flow-muted">
              Tonton demo singkat operasional kasir offline, absensi selfie HRIS, hingga laporan Google Looker Studio.
            </p>
          </Reveal>

          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {DEMO_VIDEOS.map((vid, idx) => (
              <Reveal key={vid.id} delay={idx * 0.1}>
                <motion.button
                  type="button"
                  whileHover={{ y: -8, scale: 1.01 }}
                  onClick={() => setActiveVideo(vid)}
                  className="w-full text-left flow-glass rounded-[28px] overflow-hidden group shadow-lg hover:shadow-2xl transition-all"
                >
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={vid.thumb}
                      alt={vid.title}
                      loading="lazy"
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <span className="absolute top-4 left-4 rounded-full bg-background/85 backdrop-blur-md px-3 py-1 text-[11px] font-bold flow-ink">
                      {vid.badge}
                    </span>
                    <span className="absolute top-4 right-4 rounded-full bg-black/50 backdrop-blur-md px-2.5 py-1 text-[11px] font-mono text-white">
                      {vid.duration}
                    </span>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="h-16 w-16 rounded-full bg-white/90 backdrop-blur-xl shadow-2xl grid place-items-center group-hover:scale-110 transition-transform">
                        <Play className="h-7 w-7 flow-red fill-current ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="font-extrabold text-base flow-ink">{vid.title}</div>
                    <div className="text-[11px] font-semibold flow-red mt-1.5">{vid.pageHint}</div>
                    <div className="text-xs flow-muted mt-1 flex items-center gap-1.5">
                      <Play className="h-3.5 w-3.5 flow-red" /> {vid.driveUrl ? 'Putar video demo' : 'Placeholder video — klik untuk info slot'}
                    </div>
                  </div>
                </motion.button>
              </Reveal>
            ))}
          </div>
        </section>

        {/* 3D Coverflow Carousel */}
        <section id="modul" className="py-20 overflow-hidden">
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
        <section id="industri" className="max-w-7xl mx-auto px-5 pb-24">
          <Reveal className="text-center">
            <div className="text-xs font-bold tracking-[0.3em] flow-red">SOLUSI INDUSTRI</div>
            <h2 className="mt-3 text-4xl md:text-5xl font-extrabold flow-ink">
              Cocok untuk bisnis F&amp;B <span className="flow-red">apa pun.</span>
            </h2>
          </Reveal>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {LITE_SOLUTIONS.map(({ slug, icon: I, title, short }, k) => (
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
              'Customer-Facing Display 3D (Layar Pelanggan Real-Time + Jadwal Promo)',
              'Kitchen Display System (KDS Barista & Dapur + Recall Tiket)',
              'CRM & Marketing Pro (Segmentasi VIP, Loyalty, WA Blast & Meta Ads CSV)',
              'Promo Otomatis, Paket Bundling & Voucher POS',
              'Keamanan PIN Owner (Otorisasi Poin & Laporan Shift)',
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

        {/* Value Stack + Large Digital Countdown Pricing Box */}
        <section id="harga" className="max-w-5xl mx-auto px-5 pb-24">
          <div className="flow-dark-lux rounded-[36px] p-8 md:p-14 space-y-8">
            <div className="text-center space-y-4">
              <div className="text-xs font-bold tracking-[0.25em] text-amber-300 uppercase">
                PROMO TERBATAS HARI INI — BERAKHIR DALAM
              </div>
              {/* Larger Digital Countdown */}
              <div className="inline-flex items-center justify-center gap-3">
                {[
                  [timer.h, 'JAM'],
                  [timer.m, 'MENIT'],
                  [timer.s, 'DETIK'],
                ].map(([val, lbl], idx) => (
                  <div key={lbl} className="flex items-center gap-3">
                    <div className="rounded-2xl bg-white/10 border border-white/20 px-4 py-3 min-w-[74px] md:min-w-[88px]">
                      <div className="text-3xl md:text-4xl font-black font-mono text-white leading-none">{val}</div>
                      <div className="text-[10px] tracking-widest text-white/60 mt-1">{lbl}</div>
                    </div>
                    {idx < 2 && <span className="text-2xl font-black text-red-400">:</span>}
                  </div>
                ))}
              </div>
              <h2 className="text-3xl md:text-5xl font-extrabold pt-2">
                Total Manfaat Senilai <span className="flow-red">Rp 29.500.000+</span>
              </h2>
              <p className="text-background/70 max-w-xl mx-auto text-sm">
                Hemat puluhan hingga ratusan juta rupiah biaya pengembangan sistem POS, CRM, Display Pelanggan, &amp; langganan SaaS selama bertahun-tahun.
              </p>
            </div>

            <div className="rounded-3xl bg-background/5 border border-background/10 p-6 space-y-3 text-sm">
              {[
                ['Aplikasi Kasir POS Offline + Meja QR + Printer Thermal Bluetooth', 'Rp 4.000.000'],
                ['Customer-Facing Display 3D + Kitchen Display System (KDS Dapur & Barista)', 'Rp 4.500.000'],
                ['CRM & Marketing Suite (Segmentasi VIP, Loyalty Poin, PIN Owner, WA Blast & Meta Ads CSV)', 'Rp 4.500.000'],
                ['Manajemen Promo Otomatis, Paket Bundling & Voucher POS', 'Rp 2.500.000'],
                ['Inventory, Bahan Baku, Resep BOM & Kalkulator HPP', 'Rp 4.000.000'],
                ['Finance & Akuntansi (Laba Rugi, Neraca, Jurnal, PO & Invoice)', 'Rp 4.500.000'],
                ['HRIS Lengkap (Absen Foto Selfie, Jadwal, Potongan Telat & Slip Gaji)', 'Rp 3.500.000'],
                ['Hybrid Sync Google Drive + Web Owner + Export Excel & Looker Studio', 'Rp 2.000.000'],
                ['Update Sistem Gratis Over-The-Air (OTA) Selamanya', 'Rp 1.500.000'],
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
                <div className="text-5xl md:text-6xl font-black text-emerald-400">Rp 199.000</div>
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
        {/* FAQ Accordion */}
        <section id="faq" className="max-w-4xl mx-auto px-5 pb-24">
          <Reveal className="text-center max-w-2xl mx-auto">
            <div className="text-xs font-bold tracking-[0.3em] flow-red">FAQ</div>
            <h2 className="mt-2 text-3xl md:text-4xl font-extrabold flow-ink">
              Pertanyaan yang sering <span className="flow-red">ditanyakan.</span>
            </h2>
          </Reveal>
          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = faqOpen === idx;
              return (
                <div key={item.q} className="flow-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setFaqOpen(isOpen ? null : idx)}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm md:text-base flow-ink"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180 flow-red' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm flow-muted leading-relaxed border-t border-border/50 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Upselling ke Flow F&B Pro */}
        <section id="pro-upsell" className="max-w-5xl mx-auto px-5 pb-24">
          <Reveal>
            <div className="flow-dark-lux rounded-[32px] p-8 md:p-12 border border-red-500/25 relative overflow-hidden">
              <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center">
                <div className="space-y-4">
                  <span className="inline-flex items-center gap-2 rounded-full bg-red-500/20 border border-red-400/30 px-3.5 py-1 text-[11px] font-extrabold tracking-widest text-red-300 uppercase">
                    <Sparkles className="h-3.5 w-3.5" /> SIAP EKSPANSI? · FLOW F&amp;B PRO
                  </span>
                  <h2 className="text-3xl md:text-4xl font-extrabold leading-tight text-white">
                    Punya banyak cabang atau butuh real-time cloud?{' '}
                    <span className="text-red-400">Saatnya beralih ke Flow F&amp;B Pro.</span>
                  </h2>
                  <p className="text-sm text-white/75 leading-relaxed">
                    Flow F&amp;B Lite ideal untuk 1 outlet offline-first. Jika bisnis Anda sudah berkembang ke multi-outlet, membutuhkan transaksi real-time lintas cabang, aplikasi customer, hingga armada keliling/rider — upgrade kapan saja ke ekosistem lengkap <strong>Flow F&amp;B Pro</strong>.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2.5 pt-2 text-xs text-white/90">
                    {[
                      'Multi-Outlet & Multi-Kasir Real-time',
                      '1 Backoffice Pusat + Transfer Stok Cabang',
                      'Aplikasi Customer (Order Online & Loyalty)',
                      'Mobile Selling & Armada Rider Keliling',
                      'Kitchen Display (KDS) & Layar Antrean TV',
                      'Cloud Database Real-time & Backup Otomatis',
                    ].map((feat) => (
                      <div key={feat} className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl bg-white/[0.06] border border-white/15 backdrop-blur-md p-6 text-center space-y-4">
                  <div className="text-xs font-bold tracking-widest text-amber-300 uppercase">
                    ECOSYSTEM ENTERPRISE F&amp;B
                  </div>
                  <div className="text-2xl font-extrabold text-white">Flow F&amp;B Pro</div>
                  <p className="text-xs text-white/70 leading-relaxed">
                    Solusi cloud real-time lengkap untuk brand cafe, resto, gerobak keliling, dan jaringan franchise multi-cabang.
                  </p>
                  <a
                    href="https://flowfnb.flowsstack.com/landing"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flow-btn w-full h-12 rounded-full font-extrabold text-sm inline-flex items-center justify-center gap-2"
                  >
                    Pelajari Flow F&amp;B Pro <ArrowRight className="h-4 w-4" />
                  </a>
                  <div className="text-[11px] text-white/50">
                    flowfnb.flowsstack.com/landing
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <FlowFooter />

      {/* Bottom-Left Impulse-Buying Purchase Notification */}
      <AnimatePresence>
        {showNotif && (
          <motion.div
            key={buyer.name}
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ duration: 0.35 }}
            className="fixed bottom-5 left-5 z-50 max-w-xs rounded-2xl bg-background/95 backdrop-blur-xl border border-border shadow-2xl p-3.5 pr-8 flex items-center gap-3"
          >
            <div className="h-11 w-11 rounded-full bg-emerald-500/15 text-emerald-700 font-extrabold text-sm grid place-items-center shrink-0">
              {buyer.initials}
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-[11px] flow-muted">Baru saja membeli</div>
              <div className="text-sm font-extrabold flow-ink truncate">
                {buyer.name} dari {buyer.city}
              </div>
              <div className="text-xs font-bold flow-red mt-0.5">Flow F&amp;B Lite</div>
            </div>
            <button
              type="button"
              onClick={() => setShowNotif(false)}
              className="absolute top-2 right-2 text-muted-foreground hover:text-foreground p-1"
              aria-label="Tutup notifikasi"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video Demo Modal */}
      <Dialog open={Boolean(activeVideo)} onOpenChange={(v) => !v && setActiveVideo(null)}>
        <DialogContent className="max-w-2xl rounded-3xl p-6 space-y-4">
          <DialogHeader>
            <DialogTitle>{activeVideo?.title}</DialogTitle>
            <DialogDescription className="text-xs">{activeVideo?.badge}</DialogDescription>
          </DialogHeader>
          {activeVideo?.driveUrl ? (
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black">
              <iframe src={activeVideo.driveUrl} className="w-full h-full border-0" allow="autoplay" allowFullScreen />
            </div>
          ) : (
            <div className="aspect-video w-full rounded-2xl bg-muted/60 border flex flex-col items-center justify-center p-6 text-center space-y-3">
              <Play className="h-12 w-12 flow-red" />
              <div className="font-bold">Slot Placeholder: {activeVideo?.badge}</div>
              <div className="text-xs font-semibold flow-red">{activeVideo?.pageHint}</div>
              <p className="text-xs flow-muted max-w-sm">
                Slot video Google Drive (<code className="font-mono">{activeVideo?.id}</code>) siap diisi. Anda bisa langsung lanjut mengambil promo Rp 199.000 di bawah ini.
              </p>
              <button
                onClick={() => {
                  setActiveVideo(null);
                  setCheckoutOpen(true);
                }}
                className="flow-btn rounded-full px-6 py-2.5 text-sm font-bold"
              >
                Ambil Promo Rp 199.000
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>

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

            {checkoutError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 space-y-2">
                <p className="font-semibold">Gagal membuka DOKU Checkout:</p>
                <p className="font-mono break-all">{checkoutError}</p>
                <button
                  type="button"
                  onClick={openWhatsappFallback}
                  className="underline font-semibold text-red-800 hover:text-red-900"
                >
                  Atau lanjutkan pemesanan manual via WhatsApp →
                </button>
              </div>
            )}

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
