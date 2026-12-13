import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ShoppingCart,
  LayoutDashboard,
  Store,
  UserCog,
  Cloud,
  Upload,
  CheckCircle2,
  ArrowRight,
  KeyRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { localDB } from '@/lib/local-db';
import { supabase } from '@/integrations/supabase/client';
import {
  DEFAULT_BRANCH_ID,
  DEFAULT_OWNER_PROFILE_ID,
  DEFAULT_TENANT_ID,
  ensureSeedData,
} from '@/lib/local-db/seed';
import { getDriveConfig, getStoredAccessToken } from '@/lib/google-drive-sync';
import { useAuth } from '@/hooks/useAuth';

const SETUP_KEY = 'zeger_store_setup_done';

export const OfflineLauncher = ({ onComplete, embedded = false }: { onComplete?: () => void; embedded?: boolean } = {}) => {
  const navigate = useNavigate();
  const { userProfile } = useAuth();
  const isCashierUser = ['cashier', 'bh_kasir', 'sb_kasir'].includes(userProfile?.role || '');
  const [setupDone, setSetupDone] = useState(embedded ? false : localStorage.getItem(SETUP_KEY) === '1');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [pin, setPin] = useState('1234');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const driveConnected = Boolean(getStoredAccessToken());
  const driveCfg = getDriveConfig();

  useEffect(() => {
    (async () => {
      await ensureSeedData();
      const branch = localDB.getTable('branches')[0];
      const owner = localDB.getTable('profiles').find((p) => p.role === 'ho_admin') || localDB.getTable('profiles')[0];
      if (branch) {
        setStoreName(branch.name === 'Outlet Utama' && localStorage.getItem(SETUP_KEY) !== '1' ? '' : branch.name || '');
        setAddress(branch.address || '');
        setPhone(branch.phone || '');
      }
      if (owner) {
        setOwnerName(owner.full_name === 'Owner / Admin' && localStorage.getItem(SETUP_KEY) !== '1' ? '' : owner.full_name || '');
        setEmail(owner.email === 'owner@toko.local' && localStorage.getItem(SETUP_KEY) !== '1' ? '' : owner.email || '');
        setPin(owner.pos_pin_hash || '1234');
      }
      setLoading(false);
    })();
  }, []);

  const handleSaveSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !ownerName.trim()) {
      toast.error('Nama Usaha dan Nama Owner wajib diisi');
      return;
    }
    if (pin.length < 4 || pin.length > 6 || !/^\d+$/.test(pin)) {
      toast.error('PIN harus 4–6 digit angka');
      return;
    }

    setSaving(true);
    try {
      await ensureSeedData();
      const now = new Date().toISOString();

      const tenants = localDB.getTable('tenants').map((t) =>
        t.id === DEFAULT_TENANT_ID ? { ...t, name: storeName.trim(), updated_at: now } : t
      );
      await localDB.setTable('tenants', tenants);

      const branches = localDB.getTable('branches').map((b, idx) =>
        b.id === DEFAULT_BRANCH_ID || idx === 0
          ? {
              ...b,
              name: storeName.trim(),
              address: address.trim() || b.address,
              phone: phone.trim() || b.phone,
              updated_at: now,
            }
          : b
      );
      await localDB.setTable('branches', branches);

      const profiles = localDB.getTable('profiles').map((p) =>
        p.id === DEFAULT_OWNER_PROFILE_ID || p.role === 'ho_admin'
          ? {
              ...p,
              full_name: ownerName.trim(),
              email: email.trim() || 'owner@toko.local',
              password_hash: ownerPassword.trim() || p.password_hash || '123456',
              phone: phone.trim() || p.phone,
              pos_pin_hash: pin,
              updated_at: now,
            }
          : p
      );
      await localDB.setTable('profiles', profiles);

      const ownerEmail = email.trim() || 'owner@toko.local';
      const ownerPass = ownerPassword.trim() || '123456';
      localStorage.setItem(SETUP_KEY, '1');
      await supabase.auth.signInWithPassword({ email: ownerEmail, password: ownerPass }).catch(() => {});
      if (!embedded) setSetupDone(true);
      toast.success('Profil usaha berhasil disimpan!');
      if (onComplete) onComplete();
      else if (!embedded) navigate('/admin', { replace: true });
    } finally {
      setSaving(false);
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      await localDB.importSnapshot(json);
      localStorage.setItem(SETUP_KEY, '1');
      toast.success('Data backup berhasil dipulihkan!');
      window.location.reload();
    } catch (err: any) {
      toast.error(err?.message || 'File backup tidak valid');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-2">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Menyiapkan data usaha...</p>
        </div>
      </div>
    );
  }

  if (!setupDone) {
    return (
      <div className="flow-site min-h-[100dvh] flow-hero-glow flex items-center justify-center p-4">
        <div className="w-full max-w-lg flow-card rounded-[28px] p-6 md:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Setup Profil Usaha Anda</h1>
              <p className="text-xs text-muted-foreground">
                Isi data awal sekali saja — tersimpan offline di perangkat ini.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveSetup} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Nama Usaha / Outlet *</Label>
                <Input
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Contoh: Kopi Nusantara"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Nama Pemilik (Owner) *</Label>
                <Input
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  required
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Email Login Owner *</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@kopinusantara.com"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Password Login Owner *</Label>
                <Input
                  type="password"
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  required
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>No. WhatsApp / HP</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="081234567890"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Alamat Outlet</Label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Sudirman No. 10, Jakarta"
                />
              </div>
            </div>

            <div className="space-y-1.5 rounded-2xl bg-muted/50 p-3.5 border">
              <Label className="flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 text-primary" />
                Buat PIN Owner / Kasir Utama (4–6 digit angka) *
              </Label>
              <Input
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="1234"
                inputMode="numeric"
                className="font-mono text-lg tracking-widest max-w-[180px]"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                PIN ini dipakai saat membuka Kasir (POS). Anda bisa menambah karyawan & PIN lain di Back Office nanti.
              </p>
            </div>

            <button type="submit" disabled={saving} className="flow-btn w-full h-12 rounded-2xl font-bold flex items-center justify-center gap-2 disabled:opacity-60">
              {saving ? 'Menyimpan...' : 'Simpan & Lanjutkan'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="pt-3 border-t flex items-center justify-between text-xs text-muted-foreground">
            <span>Pindahan dari HP/Tablet lama?</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 text-xs"
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" /> Restore Backup JSON
            </Button>
            <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImportBackup} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl space-y-6">
        {/* Header Usaha */}
        <div className="rounded-3xl border bg-card p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold">{storeName || 'Outlet Utama'}</h1>
              <p className="text-xs text-muted-foreground">
                Login saat ini: <strong>{userProfile?.full_name || ownerName || 'Owner'}</strong> ({isCashierUser ? 'Kasir' : 'Owner'})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                driveConnected ? 'bg-emerald-500/10 text-emerald-700' : 'bg-muted text-muted-foreground'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {driveConnected ? 'Google Drive Terhubung' : 'Google Drive Belum Terhubung'}
            </span>
          </div>
        </div>

        {/* 2 Tombol Utama */}
        <div className="grid md:grid-cols-2 gap-4">
          <button
            onClick={() => navigate('/pos')}
            className="group text-left rounded-3xl border-2 border-primary/20 bg-card hover:border-primary hover:shadow-xl transition-all p-6 md:p-7 flex flex-col justify-between gap-6"
          >
            <div className="flex items-start justify-between">
              <div className="h-14 w-14 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-md group-hover:scale-105 transition">
                <ShoppingCart className="h-7 w-7" />
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition" />
            </div>
            <div>
              <h2 className="text-xl font-bold">App Kasir (POS)</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Transaksi penjualan, cetak struk thermal Bluetooth, meja QR, Kitchen Display & tutup shift kasir.
              </p>
            </div>
          </button>

          <button
            onClick={() => {
              if (isCashierUser) {
                toast.info('Back Office khusus Owner. Silakan login dengan akun Owner.');
                navigate('/auth');
              } else {
                navigate('/admin');
              }
            }}
            className="group text-left rounded-3xl border-2 border-border bg-card hover:border-slate-900 hover:shadow-xl transition-all p-6 md:p-7 flex flex-col justify-between gap-6"
          >
            <div className="flex items-start justify-between">
              <div className="h-14 w-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition">
                <LayoutDashboard className="h-7 w-7" />
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-slate-900 group-hover:translate-x-1 transition" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Back Office (ERP)</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Kelola produk, stok & bahan baku, pembelian/PO, invoice, keuangan, akuntansi, karyawan & PIN kasir.
              </p>
            </div>
          </button>
        </div>

        {/* Shortcut Cepat */}
        <div className="grid sm:grid-cols-4 gap-3">
          <Button
            variant="outline"
            className="h-12 rounded-2xl justify-start px-4 bg-card"
            onClick={() => navigate('/auth')}
          >
            <KeyRound className="h-4 w-4 mr-2 text-amber-600" />
            Ganti Akun / PIN
          </Button>
          <Button
            variant="outline"
            className="h-12 rounded-2xl justify-start px-4 bg-card"
            onClick={() => {
              if (isCashierUser) {
                toast.info('Khusus Owner — silakan login sebagai Owner');
                navigate('/auth');
              } else {
                navigate('/settings/users');
              }
            }}
          >
            <UserCog className="h-4 w-4 mr-2 text-primary" />
            Kelola Karyawan & PIN
          </Button>
          <Button
            variant="outline"
            className="h-12 rounded-2xl justify-start px-4 bg-card"
            onClick={() => navigate('/pos/settings?tab=sync')}
          >
            <Cloud className="h-4 w-4 mr-2 text-emerald-600" />
            {driveCfg.lastSyncAt ? 'Sync Google Drive' : 'Hubungkan Google Drive'}
          </Button>
          <Button
            variant="outline"
            className="h-12 rounded-2xl justify-start px-4 bg-card"
            onClick={() => setSetupDone(false)}
          >
            <Store className="h-4 w-4 mr-2 text-slate-600" />
            Edit Profil Usaha
          </Button>
        </div>
      </div>
    </div>
  );
};

