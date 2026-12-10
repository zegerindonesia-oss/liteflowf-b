import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mail, MessageCircle, HelpCircle, Cloud, FileSpreadsheet, Printer, Sparkles } from "lucide-react";
import { openAppTour } from "@/components/common/AppTourModal";

const HelpSupport = () => {
  return (
    <div className="container mx-auto max-w-3xl p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
          <HelpCircle className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Help &amp; Support</h1>
          <p className="text-sm text-muted-foreground">Bantuan teknis, aktivasi lisensi, dan panduan penggunaan</p>
        </div>
      </div>

      <Card className="rounded-2xl border-primary/20 bg-primary/5">
        <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="font-bold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Panduan Interaktif (App Tour)
            </div>
            <p className="text-xs text-muted-foreground">
              Ikuti tur singkat 5 langkah: Profil Usaha, Produk, Buat Akun Kasir, POS, hingga Backup Google Drive.
            </p>
          </div>
          <Button onClick={openAppTour} className="rounded-xl">
            Mulai App Tour
          </Button>
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-emerald-600" />
              WhatsApp Support
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-lg font-bold tracking-wide">0813-5918-0156</p>
            <p className="text-xs text-muted-foreground">
              Konsultasi setup usaha, aktivasi kode lisensi perangkat baru, dan bantuan teknis.
            </p>
            <Button
              className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => window.open("https://wa.me/6281359180156", "_blank")}
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              Chat WhatsApp
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              Email Support
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-lg font-bold break-all">Zeger.indonesia@gmail.com</p>
            <p className="text-xs text-muted-foreground">
              Kirimkan pertanyaan, permintaan fitur, atau kendala operasional Anda melalui email.
            </p>
            <Button
              variant="outline"
              className="w-full rounded-xl"
              onClick={() => (window.location.href = "mailto:Zeger.indonesia@gmail.com")}
            >
              <Mail className="h-4 w-4 mr-2" />
              Kirim Email
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="text-base">Panduan Singkat Offline POS</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <div className="flex items-start gap-2.5">
            <Cloud className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong>Backup Google Drive &amp; Looker Studio:</strong> Buka <em>Pengaturan POS &rarr; Sinkronkan Data</em> untuk menghubungkan Google Drive dan memantau laporan online.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong>Export Excel (.xlsx):</strong> Di menu <em>Sinkronkan Data</em>, klik <strong>Export Excel (.xlsx)</strong> untuk mengunduh laporan 5 sheet siap olah.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <Printer className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
            <span>
              <strong>Printer Thermal Bluetooth:</strong> Buka <em>Pengaturan POS &rarr; Koneksi Printer</em> untuk pairing printer Bluetooth kasir.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default HelpSupport;

