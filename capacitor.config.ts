import type { CapacitorConfig } from '@capacitor/cli';
// Mixed content is allowed so the app can reach a friend's sync server on home Wi-Fi, which has no certificate.
const config: CapacitorConfig = { appId: 'app.chalkline.mobile', appName: 'Chalkline', webDir: 'dist', android: { allowMixedContent: true } };
export default config;
