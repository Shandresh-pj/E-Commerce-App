import { AppState, AppStateStatus, Linking } from 'react-native';
import { SecurityLogger } from '../../services/security/securityLogger';

export interface UpiPaymentParams {
  payeeVpa?: string;
  payeeName?: string;
  amount: number;
  transactionNote?: string;
  appLabel?: string;
}

export interface UpiLaunchResult {
  status: 'returned' | 'no_upi_app' | 'cancelled' | 'error';
  transactionId: string;
  upiUrl: string;
  appLaunched: boolean;
  appLabel: string;
}

export const DEFAULT_MERCHANT_VPA = 'svkecom@okicici';
export const DEFAULT_MERCHANT_NAME = 'SVK E-COM';

export interface UpiAppOption {
  id: string;
  name: string;
  subtitle: string;
  vpaSuffix?: string;
}

export const MOBILE_UPI_APP_OPTIONS: UpiAppOption[] = [
  { id: 'gpay', name: 'Google Pay', subtitle: 'Fast instant UPI confirmation' },
  {
    id: 'phonepe',
    name: 'PhonePe',
    subtitle: 'Direct bank-to-bank UPI transfer',
  },
  {
    id: 'paytm',
    name: 'Paytm UPI',
    subtitle: 'Paytm wallet & linked bank UPI',
  },
  { id: 'bhim', name: 'BHIM UPI', subtitle: 'NPCI official instant UPI app' },
  {
    id: 'amazon',
    name: 'Amazon Pay',
    subtitle: 'Pay via Amazon Pay UPI handle',
  },
];

export const generateUpiTransactionRef = (): string => {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SVK${Date.now()}${rand}`;
};

export const buildUpiPaymentUrl = ({
  payeeVpa = DEFAULT_MERCHANT_VPA,
  payeeName = DEFAULT_MERCHANT_NAME,
  amount,
  transactionNote = 'SVK E-COM Order Payment',
  transactionRef,
}: UpiPaymentParams & { transactionRef: string }): string => {
  const safeAmount = Math.max(1, Number(amount) || 1).toFixed(2);
  const vpa = (payeeVpa || DEFAULT_MERCHANT_VPA).trim();
  const params = [
    `pa=${encodeURIComponent(vpa)}`,
    `pn=${encodeURIComponent(payeeName)}`,
    `tr=${encodeURIComponent(transactionRef)}`,
    `tn=${encodeURIComponent(transactionNote)}`,
    `am=${encodeURIComponent(safeAmount)}`,
    'cu=INR',
  ];
  return `upi://pay?${params.join('&')}`;
};

/**
 * Triggers Android's native inbuilt UPI chooser (`upi://pay?...`) displaying
 * all installed UPI payment apps on the device and resolves when the user returns.
 */
export const launchDeviceUpiChooser = async (
  params: UpiPaymentParams,
): Promise<UpiLaunchResult> => {
  const transactionId = generateUpiTransactionRef();
  const appLabel = params.appLabel || 'Installed UPI App';
  const upiUrl = buildUpiPaymentUrl({
    ...params,
    transactionRef: transactionId,
  });

  SecurityLogger.logEvent('PAYMENT_INITIATED', {
    method: 'UPI_DEVICE_CHOOSER',
    amount: Number(params.amount) || 0,
  });

  try {
    const canOpen = await Linking.canOpenURL(upiUrl);
    if (!canOpen) {
      return {
        status: 'no_upi_app',
        transactionId,
        upiUrl,
        appLaunched: false,
        appLabel,
      };
    }

    return await new Promise<UpiLaunchResult>(resolve => {
      let settled = false;
      let leftApp = false;
      let timerId: ReturnType<typeof setTimeout> | null = null;
      let subscription: { remove: () => void } | null = null;

      const finish = (status: UpiLaunchResult['status']) => {
        if (settled) return;
        settled = true;
        if (timerId) clearTimeout(timerId);
        subscription?.remove?.();
        if (status === 'returned') {
          SecurityLogger.logEvent('PAYMENT_SUCCESS', {
            method: 'UPI_DEVICE_CHOOSER',
            transactionId,
          });
        }
        resolve({
          status,
          transactionId,
          upiUrl,
          appLaunched: true,
          appLabel,
        });
      };

      subscription = AppState.addEventListener(
        'change',
        (nextState: AppStateStatus) => {
          if (nextState === 'background' || nextState === 'inactive') {
            leftApp = true;
          } else if (nextState === 'active' && leftApp) {
            finish('returned');
          }
        },
      );

      // Fallback timeout in case OS returns focus without intermediate background event
      timerId = setTimeout(() => {
        finish('returned');
      }, 4500);

      Linking.openURL(upiUrl).catch(() => {
        finish('no_upi_app');
      });
    });
  } catch {
    return {
      status: 'no_upi_app',
      transactionId,
      upiUrl,
      appLaunched: false,
      appLabel,
    };
  }
};
