import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

export interface PaymentSuccessReceipt {
  transactionId: string;
  amount: number;
  appLabel: string;
  upiId?: string;
  message?: string;
  paidAt: string;
}

interface PaymentSuccessContextValue {
  receipt: PaymentSuccessReceipt | null;
  visible: boolean;
  showPaymentSuccess: (
    input: Omit<PaymentSuccessReceipt, 'paidAt'> & { paidAt?: string },
  ) => void;
  hidePaymentSuccess: () => void;
}

let activeGlobalListener: ((receipt: PaymentSuccessReceipt) => void) | null =
  null;

export const hasGlobalPaymentSuccessHost = () => activeGlobalListener !== null;

export const emitPaymentSuccess = (
  input: Omit<PaymentSuccessReceipt, 'paidAt'> & { paidAt?: string },
) => {
  const payload: PaymentSuccessReceipt = {
    ...input,
    paidAt:
      input.paidAt ||
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
  if (activeGlobalListener) {
    activeGlobalListener(payload);
    return true;
  }
  return false;
};

const defaultContext: PaymentSuccessContextValue = {
  receipt: null,
  visible: false,
  showPaymentSuccess: input => {
    emitPaymentSuccess(input);
  },
  hidePaymentSuccess: () => {},
};

const PaymentSuccessContext =
  createContext<PaymentSuccessContextValue>(defaultContext);

export const PaymentSuccessProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const [receipt, setReceipt] = useState<PaymentSuccessReceipt | null>(null);
  const [visible, setVisible] = useState(false);

  const showPaymentSuccess = useCallback(
    (input: Omit<PaymentSuccessReceipt, 'paidAt'> & { paidAt?: string }) => {
      const payload: PaymentSuccessReceipt = {
        ...input,
        paidAt:
          input.paidAt ||
          new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
      };
      setReceipt(payload);
      setVisible(true);
    },
    [],
  );

  const hidePaymentSuccess = useCallback(() => {
    setVisible(false);
  }, []);

  useEffect(() => {
    activeGlobalListener = showPaymentSuccess;
    return () => {
      if (activeGlobalListener === showPaymentSuccess) {
        activeGlobalListener = null;
      }
    };
  }, [showPaymentSuccess]);

  return (
    <PaymentSuccessContext.Provider
      value={{ receipt, visible, showPaymentSuccess, hidePaymentSuccess }}
    >
      {children}
    </PaymentSuccessContext.Provider>
  );
};

export const usePaymentSuccess = () => useContext(PaymentSuccessContext);
