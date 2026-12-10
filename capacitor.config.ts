import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.aurix.space",
  appName: "AURIX",
  webDir: "android-web",
  backgroundColor: "#08090c",
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1100,
      backgroundColor: "#08090c",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false
    }
  },
  server: { allowNavigation: ["aurix-space.vercel.app"] },
  android: { allowMixedContent: false }
};

export default config;
