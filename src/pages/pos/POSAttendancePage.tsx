import { useEffect, useRef, useState } from 'react';
import { POSPageShell } from '@/components/pos/POSPageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { localDB } from '@/lib/local-db';
import { ensureSeedData } from '@/lib/local-db/seed';
import { clockInEmployee, clockOutEmployee, HRISAttendance } from '@/lib/hris';
import { Camera, Clock, LogIn, LogOut, UserCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

interface StaffItem {
  id: string;
  full_name: string;
  role: string;
  pos_pin_hash?: string;
}

const POSAttendancePage = () => {
  const [now, setNow] = useState(new Date());
  const [staff, setStaff] = useState<StaffItem[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [pin, setPin] = useState('');
  const [photo, setPhoto] = useState<string>('');
  const [cameraActive, setCameraActive] = useState(false);
  const [todayLogs, setTodayLogs] = useState<HRISAttendance[]>([]);
  const [busy, setBusy] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    await ensureSeedData();
    const profiles = localDB
      .getTable('profiles')
      .filter((p) => p.is_active !== false && !['rider', 'bh_rider', 'sb_rider', 'customer'].includes(p.role)) as StaffItem[];
    setStaff(profiles);
    if (!selectedId && profiles[0]) setSelectedId(profiles[0].id);

    const todayStr = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
    const logs = (localDB.getTable('hris_attendance') as HRISAttendance[]).filter((a) => a.date === todayStr);
    setTodayLogs(logs);
  };

  useEffect(() => {
    loadData();
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearInterval(t);
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 480 } });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      }, 50);
    } catch {
      // Fallback to native camera capture input on Android
      fileInputRef.current?.click();
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, 360, 360);
      setPhoto(canvas.toDataURL('image/jpeg', 0.72));
    }
    stopCamera();
  };

  const handleFileCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 360;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 360, 360);
          setPhoto(canvas.toDataURL('image/jpeg', 0.72));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleClock = async (type: 'in' | 'out') => {
    const emp = staff.find((s) => s.id === selectedId);
    if (!emp) return toast.error('Pilih karyawan terlebih dahulu');
    const expectedPin = String(emp.pos_pin_hash || '1234');
    if (pin.trim() !== expectedPin) {
      return toast.error('PIN karyawan salah');
    }
    if (!photo) {
      return toast.error('Ambil foto selfie absensi terlebih dahulu');
    }

    setBusy(true);
    try {
      if (type === 'in') {
        const res = await clockInEmployee({
          profileId: emp.id,
          employeeName: emp.full_name,
          photoDataUrl: photo,
        });
        toast.success(
          res.late_minutes > 0
            ? `${emp.full_name} Clock-In (Terlambat ${res.late_minutes} menit)`
            : `${emp.full_name} Clock-In Tepat Waktu!`
        );
      } else {
        const res = await clockOutEmployee({
          profileId: emp.id,
          employeeName: emp.full_name,
          photoDataUrl: photo,
        });
        toast.success(`${emp.full_name} Clock-Out berhasil (${Math.round((res.work_minutes / 60) * 10) / 10} jam kerja)`);
      }
      setPin('');
      setPhoto('');
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Gagal mencatat absensi');
    } finally {
      setBusy(false);
    }
  };

  return (
    <POSPageShell title="Absensi Karyawan (Time Clock)">
      {() => (
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Live Clock Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-[#e11d2a] to-[#b91c1c] text-white p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg">
            <div>
              <div className="text-xs uppercase tracking-wider text-white/80 font-semibold">Time Clock Standar POS</div>
              <div className="text-3xl md:text-4xl font-black font-mono tracking-tight mt-1">
                {now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <div className="text-sm text-white/85 mt-0.5">
                {now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
            </div>
            <div className="rounded-2xl bg-white/15 backdrop-blur px-4 py-3 text-right">
              <div className="text-xs text-white/80">Hadir Hari Ini</div>
              <div className="text-2xl font-bold">{todayLogs.length} Karyawan</div>
            </div>
          </div>

          <div className="grid lg:grid-cols-[1fr_1.1fr] gap-6">
            {/* Left: Form Absen + Foto */}
            <div className="rounded-3xl border bg-background p-5 space-y-4">
              <h2 className="font-bold text-base flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-primary" />
                Catat Kehadiran (Masuk / Pulang)
              </h2>

              <div className="space-y-1.5">
                <Label className="text-xs">Pilih Nama Karyawan</Label>
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-medium"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Masukkan PIN Karyawan</Label>
                <Input
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••"
                  className="h-11 rounded-xl font-mono text-center text-lg tracking-[0.4em]"
                />
              </div>

              {/* Camera Selfie Box */}
              <div className="space-y-2">
                <Label className="text-xs">Foto Selfie Absensi (Wajib)</Label>
                <div className="rounded-2xl border-2 border-dashed bg-muted/30 p-4 flex flex-col items-center justify-center gap-3 min-h-[210px]">
                  {cameraActive ? (
                    <>
                      <video ref={videoRef} className="h-44 w-44 rounded-2xl object-cover bg-black" playsInline muted />
                      <div className="flex gap-2">
                        <Button type="button" onClick={capturePhoto} className="rounded-xl">
                          <Camera className="h-4 w-4 mr-1.5" /> Ambil Foto
                        </Button>
                        <Button type="button" variant="outline" onClick={stopCamera} className="rounded-xl">
                          Batal
                        </Button>
                      </div>
                    </>
                  ) : photo ? (
                    <>
                      <img src={photo} alt="Selfie Absensi" className="h-44 w-44 rounded-2xl object-cover border shadow" />
                      <Button type="button" variant="outline" size="sm" onClick={startCamera} className="rounded-xl">
                        <Camera className="h-4 w-4 mr-1.5" /> Foto Ulang
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                        <Camera className="h-7 w-7" />
                      </div>
                      <p className="text-xs text-muted-foreground text-center">
                        Ambil foto selfie sebagai bukti absensi anti-titip absen
                      </p>
                      <Button type="button" variant="outline" onClick={startCamera} className="rounded-xl">
                        <Camera className="h-4 w-4 mr-1.5" /> Buka Kamera Selfie
                      </Button>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="user"
                    className="hidden"
                    onChange={handleFileCapture}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => handleClock('in')}
                  className="h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  <LogIn className="h-4 w-4 mr-2" /> Clock-In (Masuk)
                </Button>
                <Button
                  type="button"
                  disabled={busy}
                  variant="destructive"
                  onClick={() => handleClock('out')}
                  className="h-12 rounded-2xl font-bold"
                >
                  <LogOut className="h-4 w-4 mr-2" /> Clock-Out (Pulang)
                </Button>
              </div>
            </div>

            {/* Right: Log Hari Ini */}
            <div className="rounded-3xl border bg-background p-5 space-y-4">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Log Kehadiran Hari Ini
              </h2>

              <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                {todayLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">Belum ada absensi hari ini.</p>
                ) : (
                  todayLogs.map((log) => (
                    <div key={log.id} className="rounded-2xl border p-3 flex items-center gap-3">
                      {log.clock_in_photo ? (
                        <img
                          src={log.clock_in_photo}
                          alt={log.employee_name}
                          className="h-12 w-12 rounded-xl object-cover border shrink-0"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center shrink-0">
                          <UserCheck className="h-5 w-5 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm truncate">{log.employee_name}</div>
                        <div className="text-xs text-muted-foreground">
                          Masuk: {new Date(log.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          {log.clock_out
                            ? ` · Pulang: ${new Date(log.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
                            : ' · Sedang bertugas'}
                        </div>
                      </div>
                      {log.late_minutes > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-700 px-2.5 py-1 text-[11px] font-bold shrink-0">
                          <AlertTriangle className="h-3 w-3" /> Telat {log.late_minutes}m
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-700 px-2.5 py-1 text-[11px] font-bold shrink-0">
                          <CheckCircle2 className="h-3 w-3" /> Tepat Waktu
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </POSPageShell>
  );
};

export default POSAttendancePage;

