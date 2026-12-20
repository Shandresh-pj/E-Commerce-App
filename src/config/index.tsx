import { Platform } from 'react-native';
import { name as appName } from '../../app.json';

const base = '/api';

// Never ship cleartext local LAN servers in release builds
const USE_LOCAL_SERVER = false;

const LOCAL_HOST =
  Platform.OS === 'android' ? '10.134.229.159:3000' : 'localhost:3000';
const LIVE_HOST = 'new-e-commerce-backend-xt4w.onrender.com';

const useLocal = __DEV__ && USE_LOCAL_SERVER;
const domain = useLocal ? LOCAL_HOST : LIVE_HOST;
const protocol = useLocal ? 'http' : 'https';

const Defaults = {
  appName: appName,
  domain,
  defaultLocale: {
    lang: 'en',
  },
  isDev: __DEV__,
  app: {
    platforms: ['ios', 'android'],
  },
  apis: {
    api_key: '',
    baseUrl: `${protocol}://${domain}`,
    imageUrl: '/images',
    public: {
      base: `${base}`,
      backend: `${base}`,
    },
    user: {
      apiPath: '/api',
      base: `${base}`,
      login: `${base}/Auth/Login`,
      signup: `${base}/Auth/Signup`,
      logout: `${base}/Logout`,
    },
  },
};

export default Defaults;
