import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'tz.shulevibes.app',
  appName: 'ShuleVibes',
  webDir: 'dist',
  android: { backgroundColor: '#D9EDDF' },
  plugins: {
    LocalNotifications: { smallIcon: 'ic_stat_notify', iconColor: '#14532D' },
  },
};

export default config;
