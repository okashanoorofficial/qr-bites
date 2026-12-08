import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Optional Android wrapper (phase 2). The web app is the product; this
 * shell simply loads the deployed site in a native frame.
 *
 * Before using it, install the Capacitor packages and generate the
 * android/ project (see README → "Android app (Capacitor)"):
 *   npm install @capacitor/core @capacitor/android
 *   npm install -D @capacitor/cli
 *   npx cap init "QR Bites" "com.qrbites.app" --web-dir public
 *   npx cap add android
 *
 * This file is excluded from the web app's tsconfig until then.
 */
const config: CapacitorConfig = {
  appId: "com.qrbites.app",
  appName: "QR Bites",
  webDir: "public",
  server: {
    url: "https://qr-bites.vercel.app",
    cleartext: false,
    allowNavigation: ["qr-bites.vercel.app"],
  },
};

export default config;
