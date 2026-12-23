import { supabase } from '@/integrations/supabase/client';

export function intlPhoneDigits(phone?: string | null): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('62')) return digits;
  return '62' + digits;
}

export function validCustomerPin(pin?: string | null): boolean {
  return /^[0-9]{4,6}$/.test(String(pin || '').trim());
}

export function entryState(hasPin: boolean, hasProfile: boolean): 'pin' | 'setup' | 'ready' {
  if (!hasPin) return 'setup';
  return hasProfile ? 'ready' : 'pin';
}

export class CustomerAccessError extends Error {
  constructor(message: string, public state?: string) { super(message); }
}

export async function requestCustomerAccess(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('customer-access', { body });
  if (error) {
    const response = 'context' in error && error.context instanceof Response ? await error.context.json().catch(() => null) : null;
    throw new CustomerAccessError(response?.error || 'Layanan akun belum tersedia di mode offline.', response?.state);
  }
  if (data?.error) throw new CustomerAccessError(data.error, data.state);
  return data;
}

export async function acceptCustomerSession(data: { session?: { access_token: string; refresh_token: string } }) {
  if (!data?.session) throw new CustomerAccessError('Sesi belum tersedia. Coba masuk kembali.');
  const { error } = await supabase.auth.setSession(data.session);
  if (error) throw new CustomerAccessError('Sesi belum dapat disimpan. Coba masuk kembali.');
  const verified = await supabase.auth.getUser();
  if (verified.error || !verified.data.user) {
    await supabase.auth.signOut();
    throw new CustomerAccessError('Sesi berakhir. Silakan masuk kembali.');
  }
}
