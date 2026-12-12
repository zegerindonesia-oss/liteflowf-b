import { FlowLogo } from '@/components/flow/FlowLogo';
import { Button } from '@/components/ui/button';
import {
  Download,
  BookOpen,
  Smartphone,
  KeyRound,
  Store,
  UserCog,
  Cloud,
  CheckCircle2,
  MessageCircle,
  Mail,
} from 'lucide-react';

export const LiteDownloadPage = () => {
  const apkUrl =
    import.meta.env.VITE_APK_DOWNLOAD_URL ||
    'https://github.com/zegerindonesia-oss/liteflowf-b/releases/latest/download/FlowFnBLite-v1.0.4.apk';

  return (
    <div className="flow-site min-h-screen flow-hero-glow flex flex-col justify-between p-6">
      <div className="max-w-xl mx-auto w-full my-auto space-y-6">
        <div className="flex justify-center">
          <FlowLogo size="md" />
        </div>

        <div className="flow-card rounded-[28px] p-7 md:p-8 space-y-6 text-center">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Smartphone className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold flow-ink">Download Flow F&amp;B Lite</h1>
            <p className="text-sm flow-muted">
              Aplikasi POS Kasir &amp; ERP Offline (Sekali Bayar) untuk HP &amp; Tablet Android.
            </p>
          </div>

          <a href={apkUrl} download className="block">
            <button className="flow-btn w-full h-12 rounded-2xl font-bold flex items-center justify-center gap-2">
              <Download className="h-5 w-5" /> Download APK Android (v1.0.4)
            </button>
          </a>

          <div className="rounded-2xl bg-muted/50 border p-4 text-left space-y-2 text-xs flow-muted">
            <div className="font-bold flow-ink">Cara Install di Android:</div>
            <ol className="list-decimal pl-4 space-y-1">
              <li>Download file APK di atas, lalu tap file yang sudah terunduh.</li>
              <li>Jika muncul peringatan, pilih <strong>Izinkan / Allow from this source</strong> lalu klik <strong>Install</strong>.</li>
              <li>Buka aplikasi &amp; masukkan <strong>Kode Lisensi</strong> yang dikirimkan ke email Anda.</li>
            </ol>
          </div>

          <div className="pt-2 border-t flex justify-center gap-4 text-xs">
            <a href="/panduan" className="font-bold flow-red hover:underline flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" /> Lihat Panduan Penggunaan
            </a>
          </div>
        </div>
      </div>

      <p className="text-center text-xs flow-muted pt-6">
        Butuh bantuan? Email: Zeger.indonesia@gmail.com · WA: 0813-5918-0156
      </p>
    </div>
  );
};

export const LiteGuidePage = () => {
  const steps = [
    {
      icon: Download,
      title: '1. Download & Install APK',
      desc: 'Unduh APK dari halaman Download, lalu install di HP atau Tablet Android kasir Anda.',
    },
    {
      icon: KeyRound,
      title: '2. Aktivasi Kode Lisensi',
      desc: 'Buka aplikasi dan masukkan Kode Lisensi 10 karakter dari email pembelian Anda (aktivasi butuh internet 1x saja, setelah itu 100% offline).',
    },
    {
      icon: Store,
      title: '3. Setup Profil Usaha & Login Owner',
      desc: 'Isi Nama Usaha, Nama Owner, Email & Password Login Owner, serta PIN Kasir. Setelah disimpan, Anda langsung masuk ke Dashboard Back Office.',
    },
    {
      icon: UserCog,
      title: '4. Input Menu & Buat Akun Kasir',
      desc: 'Tambahkan produk/menu di Data Master → Produk. Buat akun Kasir (Email, Password, & PIN) di Settings → User Management agar kasir bisa login ke layar POS.',
    },
    {
      icon: Cloud,
      title: '5. Backup Google Drive & Looker Studio',
      desc: 'Buka Settings → Update & Sinkronisasi untuk menghubungkan Google Drive (backup otomatis + laporan Google Sheets untuk Looker Studio) dan Export Excel.',
    },
  ];

  return (
    <div className="flow-site min-h-screen flow-hero-glow p-6 md:p-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <FlowLogo size="md" />
          <a href="/download">
            <Button className="rounded-xl">
              <Download className="h-4 w-4 mr-1.5" /> Download APK
            </Button>
          </a>
        </div>

        <div className="flow-card rounded-[28px] p-6 md:p-8 space-y-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold flow-ink">Panduan Penggunaan Flow F&amp;B Lite</h1>
            <p className="text-sm flow-muted mt-1">
              Langkah cepat mulai dari install APK hingga operasional kasir &amp; laporan online Owner.
            </p>
          </div>

          <div className="space-y-4">
            {steps.map((s) => (
              <div key={s.title} className="rounded-2xl border bg-background p-4 flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-bold text-sm flow-ink">{s.title}</h2>
                  <p className="text-xs flow-muted mt-1 leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-1.5">
            <div className="font-bold flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-amber-600" /> Catatan Penting
            </div>
            <ul className="list-disc pl-4 space-y-1">
              <li>Selalu hubungkan <strong>Google Drive</strong> atau lakukan <strong>Export JSON/Excel</strong> secara berkala agar data aman jika perangkat rusak/hilang.</li>
              <li>1 Kode Lisensi berlaku permanen untuk 1 perangkat Android.</li>
            </ul>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 border-t">
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => window.open('https://wa.me/6281359180156', '_blank')}
            >
              <MessageCircle className="h-4 w-4 mr-1.5 text-emerald-600" /> WhatsApp: 0813-5918-0156
            </Button>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => (window.location.href = 'mailto:Zeger.indonesia@gmail.com')}
            >
              <Mail className="h-4 w-4 mr-1.5 text-primary" /> Zeger.indonesia@gmail.com
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

