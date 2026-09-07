import { Platform } from 'react-native';
import { name as appName } from '../../app.json';

const base = '/api';

// Set to true to use your local development server; false for live Render cloud
const USE_LOCAL_SERVER = true;

// For Android Emulator (10.0.2.2:3000), iOS Simulator (localhost:3000), or Physical Device (192.168.29.101:3000)
const LOCAL_HOST = Platform.OS === 'android' ? '192.168.29.101:3000' : 'localhost:3000';
const LIVE_HOST = 'new-e-commerce-backend-xt4w.onrender.com';

const domain = USE_LOCAL_SERVER ? LOCAL_HOST : LIVE_HOST;
const protocol = USE_LOCAL_SERVER ? 'http' : 'https';

const Defaults = {
  appName: appName,
  domain,
  defaultLocale: {
    lang: 'ta'
  },
  isDev: __DEV__,
  app: {
    platforms: ['ios', 'android']
  },
  apis: {
    api_key: 264895216548969,
    baseUrl: `${protocol}://${domain}`,
    imageUrl: '/images',
    public: {
      base: `${base}`,
      backend: `${base}`
    },
    user: {
      apiPath: '/api',
      base: `${base}`,
      login: `${base}/Auth/Login`,
      signup: `${base}/Auth/Signup`,
      logout: `${base}/Logout`
    }
  }
};

export default Defaults;
