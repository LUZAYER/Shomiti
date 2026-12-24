import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.somitihisab.app',
  appName: 'Somiti Hisab',
  webDir: 'dist',
  server: {
    url: 'https://shomiti-murex.vercel.app',
    cleartext: false,
    androidScheme: 'https'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#087443',
      showSpinner: false
    },
    StatusBar: {
      backgroundColor: '#087443',
      style: 'LIGHT'
    }
  }
};

export default config;
