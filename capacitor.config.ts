import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Offline APK Capacitor config.
 * Loads directly from local bundled `dist/` (no remote server URL required).
 */
const targets = {
  pos: { appId: 'com.zegerpos.offline', appName: 'Flow F&B Lite', path: '/pos', dir: 'native/pos' },
  rider: { appId: 'com.zeger.rider.offline', appName: 'Zeger Rider Offline', path: '/mobile-seller', dir: 'native/rider' },
  customer: { appId: 'com.zeger.customer.offline', appName: 'Zeger Offline', path: '/customer-app', dir: 'native/customer' },
} as const;

const key = (process.env.APP_TARGET || 'pos') as keyof typeof targets;
const t = targets[key] ?? targets.pos;

const config: CapacitorConfig = {
  appId: t.appId,
  appName: t.appName,
  webDir: 'dist',
  android: { path: `${t.dir}/android`, allowMixedContent: true },
  ios: { path: `${t.dir}/ios` },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2500,
      launchAutoHide: true,
      launchFadeOutDuration: 400,
      backgroundColor: '#ffffff',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
  },
};

export default config;
