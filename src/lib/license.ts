import { localDB } from './local-db/storage';

const DEVICE_ID_KEY = 'zeger_device_id_v1';
const LICENSE_KEY = 'zeger_license_code_v1';

// ECDSA P-256 Public Key (Verify-Only — safe to embed in APK, cannot forge keys)
const PUBLIC_JWK: JsonWebKey = {
  kty: 'EC',
  crv: 'P-256',
  x: 'tD1mAtf6oDfNGtmBbiJC_UX_lNCEZcF3uZM5dh_Pgx0',
  y: 'EvQayeahJ7qFegRhBbolTgdHR-3i7nT0Er6p0MwUyOA',
};

export interface LicensePayload {
  d: string; // Device ID
  n: string; // Store / Buyer name
  t: 'PRO' | 'ENTERPRISE' | 'LIFETIME'; // Tier
  e: string; // Expiry YYYY-MM-DD or 'LIFETIME'
  i: string; // Issued date
}

export interface LicenseStatus {
  valid: boolean;
  deviceId: string;
  payload?: LicensePayload;
  reason?: string;
}

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const pad = '='.repeat((4 - (b64url.length % 4)) % 4);
  const base64 = (b64url + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

async function computeFingerprintSalt(): Promise<string> {
  const raw = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    Intl.DateTimeFormat().resolvedOptions().timeZone || '',
  ].join('|');
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(buf).slice(0, 4))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  return '0000';
}

export async function getDeviceId(): Promise<string> {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = await localDB.getMeta<string>(DEVICE_ID_KEY);
  }
  if (!id) {
    const hw = await computeFingerprintSalt();
    const rand = Array.from(crypto.getRandomValues(new Uint8Array(4)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    id = `ZGR-${hw.slice(0, 4)}-${rand.slice(0, 4)}-${rand.slice(4, 8)}`;
  }
  localStorage.setItem(DEVICE_ID_KEY, id);
  await localDB.setMeta(DEVICE_ID_KEY, id);
  return id;
}

export async function verifyLicenseCode(code: string, deviceId?: string): Promise<LicenseStatus> {
  const currentDeviceId = deviceId || (await getDeviceId());
  const clean = code.trim();

  if (!clean.startsWith('ZGR1.')) {
    return { valid: false, deviceId: currentDeviceId, reason: 'Format kode lisensi tidak valid' };
  }

  const parts = clean.split('.');
  if (parts.length !== 3) {
    return { valid: false, deviceId: currentDeviceId, reason: 'Struktur kode lisensi rusak' };
  }

  const [, payloadB64, sigB64] = parts;

  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      PUBLIC_JWK,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );

    const dataBytes = new TextEncoder().encode(payloadB64);
    const sigBytes = base64UrlToUint8Array(sigB64);

    const isVerified = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      sigBytes,
      dataBytes
    );

    if (!isVerified) {
      return { valid: false, deviceId: currentDeviceId, reason: 'Signature lisensi tidak sah (palsu)' };
    }

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(payloadB64));
    const payload: LicensePayload = JSON.parse(payloadJson);

    if (payload.d !== currentDeviceId) {
      return {
        valid: false,
        deviceId: currentDeviceId,
        reason: `Lisensi ini terdaftar untuk perangkat lain (${payload.d}), tidak bisa di-copy ke perangkat ini.`,
      };
    }

    if (payload.e && payload.e !== 'LIFETIME') {
      const today = new Date().toISOString().slice(0, 10);
      if (today > payload.e) {
        return {
          valid: false,
          deviceId: currentDeviceId,
          payload,
          reason: `Masa aktif lisensi telah berakhir pada ${payload.e}`,
        };
      }
    }

    return { valid: true, deviceId: currentDeviceId, payload };
  } catch {
    return { valid: false, deviceId: currentDeviceId, reason: 'Gagal memverifikasi kode lisensi' };
  }
}

export async function getStoredLicenseStatus(): Promise<LicenseStatus> {
  const deviceId = await getDeviceId();
  const code = localStorage.getItem(LICENSE_KEY) || (await localDB.getMeta<string>(LICENSE_KEY));
  if (!code) {
    return { valid: false, deviceId, reason: 'Aplikasi belum diaktivasi' };
  }
  return verifyLicenseCode(code, deviceId);
}

export async function saveAndActivateLicense(code: string): Promise<LicenseStatus> {
  const status = await verifyLicenseCode(code);
  if (status.valid) {
    localStorage.setItem(LICENSE_KEY, code.trim());
    await localDB.setMeta(LICENSE_KEY, code.trim());
  }
  return status;
}

export async function clearStoredLicense(): Promise<void> {
  localStorage.removeItem(LICENSE_KEY);
  await localDB.setMeta(LICENSE_KEY, null);
}

