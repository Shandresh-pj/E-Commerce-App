import { useEffect } from 'react';
import { Platform } from 'react-native';
import SpInAppUpdates, {
  IAUUpdateKind,
  StartUpdateOptions,
} from 'sp-react-native-in-app-updates';

const useInAppUpdate = () => {
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    try {
      const inAppUpdates = new SpInAppUpdates(false);
      inAppUpdates
        .checkNeedsUpdate()
        .then(result => {
          if (result.shouldUpdate) {
            const updateOptions: StartUpdateOptions = {
              updateType: IAUUpdateKind.IMMEDIATE,
            };
            inAppUpdates.startUpdate(updateOptions);
          }
        })
        .catch(() => {
          // Non-fatal in-app update check failure
        });
    } catch {
      // Native module unavailable — sideloaded build, skip silently
    }
  }, []);
};

export default useInAppUpdate;
