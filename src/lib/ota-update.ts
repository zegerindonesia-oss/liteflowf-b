import { Capacitor } from '@capacitor/core';
import { LiveUpdate } from '@capawesome/capacitor-live-update';

export const APP_VERSION = import.meta.env.VITE_APP_VERSION || '1.0.0';
const OTA_URL_KEY = 'zeger_ota_manifest_url_v1';
const OTA_INSTALLED_KEY = 'zeger_ota_installed_version_v1';
const DEFAULT_MANIFEST_URL = import.meta.env.VITE_OTA_MANIFEST_URL || '';

export interface OtaManifest {
  version: string;
  bundleUrl: string;
  notes?: string;
  releasedAt?: string;
}

export function getOtaManifestUrl(): string {
  return localStorage.getItem(OTA_URL_KEY) || DEFAULT_MANIFEST_URL;
}

export function setOtaManifestUrl(url: string) {
  localStorage.setItem(OTA_URL_KEY, url.trim());
}

export function getCurrentAppVersion(): string {
  return localStorage.getItem(OTA_INSTALLED_KEY) || APP_VERSION;
}

export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** Must be called once at app startup on native APK so LiveUpdate confirms bundle health. */
export async function initOtaReady(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LiveUpdate.ready();
  } catch (err) {
    console.warn('[OTA] LiveUpdate.ready() skipped:', err);
  }
}

export async function checkForOtaUpdate(customUrl?: string): Promise<{
  hasUpdate: boolean;
  currentVersion: string;
  manifest?: OtaManifest;
  error?: string;
}> {
  const url = (customUrl ?? getOtaManifestUrl()).trim();
  const currentVersion = getCurrentAppVersion();

  if (!url) {
    return {
      hasUpdate: false,
      currentVersion,
      error: 'URL manifest update (version.json) belum dikonfigurasi.',
    };
  }
  if (!navigator.onLine) {
    return {
      hasUpdate: false,
      currentVersion,
      error: 'Perangkat sedang offline. Hubungkan ke internet untuk cek update.',
    };
  }

  try {
    const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const manifest: OtaManifest = await res.json();
    if (!manifest?.version || !manifest?.bundleUrl) {
      throw new Error('Format version.json tidak valid');
    }
    const hasUpdate = compareVersions(manifest.version, currentVersion) > 0;
    return { hasUpdate, currentVersion, manifest };
  } catch (err: any) {
    return {
      hasUpdate: false,
      currentVersion,
      error: err?.message || 'Gagal memeriksa pembaruan',
    };
  }
}

export async function downloadAndApplyOtaUpdate(manifest: OtaManifest): Promise<{ ok: boolean; message: string }> {
  if (!Capacitor.isNativePlatform()) {
    return {
      ok: false,
      message: `Versi baru v${manifest.version} tersedia! Instalasi OTA berjalan otomatis pada APK Android.`,
    };
  }

  try {
    await LiveUpdate.downloadBundle({
      url: manifest.bundleUrl,
      bundleId: manifest.version,
    });
    await LiveUpdate.setNextBundle({ bundleId: manifest.version });
    localStorage.setItem(OTA_INSTALLED_KEY, manifest.version);
    await LiveUpdate.reload();
    return { ok: true, message: `Berhasil update ke v${manifest.version}` };
  } catch (err: any) {
    return { ok: false, message: err?.message || 'Gagal mengunduh / memasang update OTA' };
  }
}

