import { ReactNode, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { OfflineLauncher } from '@/pages/OfflineLauncher';

/** Offline POS ERP: first run shows Store Setup; afterwards goes directly to Back Office (or POS for cashiers). */
export const HomeGate = ({ children }: { children: ReactNode }) => {
  const { user, userProfile, loading } = useAuth();
  const profileEmail = (userProfile as any)?.email;
  const alreadyConfigured =
    localStorage.getItem('zeger_store_setup_done') === '1' ||
    (profileEmail && profileEmail !== 'owner@toko.local');
  const [setupDone, setSetupDone] = useState(() => Boolean(alreadyConfigured));
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-2">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Memuat workspace...</p>
        </div>
      </div>
    );
  }
  const explicitlySignedOut = localStorage.getItem('zeger_offline_signed_out_v1') === '1';
  if (!setupDone && !alreadyConfigured && !explicitlySignedOut) {
    return <OfflineLauncher onComplete={() => { localStorage.setItem('zeger_store_setup_done', '1'); setSetupDone(true); }} />;
  }
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};
