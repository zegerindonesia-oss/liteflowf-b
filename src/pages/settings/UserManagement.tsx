import { EnhancedUserManagement } from "@/components/user/EnhancedUserManagement";
import { ComprehensiveUserForm } from "@/components/user/ComprehensiveUserForm";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SyncButton } from "@/components/common/SyncButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, UserPlus, KeyRound } from "lucide-react";
import { useState } from "react";
import { localDB } from "@/lib/local-db";
import { DEFAULT_BRANCH_ID, DEFAULT_TENANT_ID } from "@/lib/local-db/seed";
import { toast } from "sonner";

const SettingsUserManagement = () => {
  const { userProfile } = useAuth();
  const [isComprehensiveFormOpen, setIsComprehensiveFormOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPin, setNewPin] = useState("1234");
  const [newRole, setNewRole] = useState<"bh_kasir" | "branch_manager" | "ho_admin">("bh_kasir");
  const [creating, setCreating] = useState(false);

  if (!userProfile) {
    return <div>Loading...</div>;
  }

  const handleUserCreated = () => {
    window.location.reload();
  };

  const handleQuickCreateCashier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return toast.error("Nama karyawan wajib diisi");
    if (!newEmail.trim()) return toast.error("Email login wajib diisi");
    if (!newPassword.trim()) return toast.error("Password login wajib diisi");
    if (newPin.length < 4 || newPin.length > 6 || !/^\d+$/.test(newPin)) {
      return toast.error("PIN harus 4–6 digit angka");
    }
    setCreating(true);
    try {
      const profiles = localDB.getTable("profiles");
      const cleanEmail = newEmail.trim().toLowerCase();
      if (profiles.some((p) => String(p.email || "").toLowerCase() === cleanEmail)) {
        toast.error("Email sudah terdaftar, gunakan email lain");
        return;
      }
      const now = new Date().toISOString();
      const record = {
        id: `prof-${Date.now()}`,
        user_id: `user-${Date.now()}`,
        tenant_id: DEFAULT_TENANT_ID,
        branch_id: userProfile.branch_id || DEFAULT_BRANCH_ID,
        full_name: newName.trim(),
        email: cleanEmail,
        password_hash: newPassword.trim(),
        role: newRole,
        pos_pin_hash: newPin,
        is_active: true,
        created_at: now,
        updated_at: now,
      };
      await localDB.setTable("profiles", [...profiles, record]);
      toast.success(`User "${record.full_name}" (${cleanEmail}) berhasil disimpan!`);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewPin("1234");
      setTimeout(() => window.location.reload(), 500);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">User Management</h1>
            <p className="text-muted-foreground">Kelola pengguna dan hak akses</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            onClick={() => setIsComprehensiveFormOpen(true)}
            className="bg-primary hover:bg-primary/90"
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Tambah User (Advanced)
          </Button>
          <SyncButton />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-primary" />
            Tambah User Kasir / Karyawan &amp; PIN (Offline)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleQuickCreateCashier} className="grid sm:grid-cols-6 gap-3 items-end">
            <div className="space-y-1">
              <Label className="text-xs">Nama Karyawan</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Contoh: Rina" required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email Login</Label>
              <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="rina@toko.com" required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Password Login</Label>
              <Input type="text" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="123456" required />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">PIN Kasir (4–6 angka)</Label>
              <Input
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="1234"
                inputMode="numeric"
                className="font-mono"
                required
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Peran / Role</Label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as any)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="bh_kasir">Kasir POS (Terbatas)</option>
                <option value="branch_manager">Manager Cabang</option>
                <option value="ho_admin">Owner / Admin (Penuh)</option>
              </select>
            </div>
            <Button type="submit" disabled={creating} className="h-10">
              <UserPlus className="h-4 w-4 mr-1.5" />
              {creating ? "Menyimpan..." : "Simpan User"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>User Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <EnhancedUserManagement 
            role={userProfile.role as any} 
            branchId={userProfile.branch_id || undefined} 
          />
        </CardContent>
      </Card>

      <ComprehensiveUserForm
        isOpen={isComprehensiveFormOpen}
        onClose={() => setIsComprehensiveFormOpen(false)}
        onSuccess={handleUserCreated}
        userRole={userProfile.role}
        branchId={userProfile.branch_id || undefined}
      />
    </div>
  );
};

export default SettingsUserManagement;