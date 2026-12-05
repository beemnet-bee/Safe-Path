import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor configuration — the Android app packages the SAME Vite
 * production build (dist/) as its web assets and talks to the deployed
 * Vercel API over HTTPS. Database credentials never enter the app.
 *
 * Set VITE_API_BASE_URL to the deployed API before building for Android:
 *   VITE_API_BASE_URL=https://your-deployment.vercel.app/api npm run build
 *   npx cap sync android
 */
const config: CapacitorConfig = {
  appId: "com.safepath.ethiopia",
  appName: "SafePath Ethiopia",
  webDir: "dist",
  android: {
    allowMixedContent: false,
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
