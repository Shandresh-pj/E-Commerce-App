import { getAsyncData, setAsyncData } from '../utils/storage';
import { getData, postData } from './main-service';

export const WALLET_BALANCE_KEY = 'svk_wallet_balance';
export const WALLET_TXNS_KEY = 'svk_wallet_transactions';
export const LOCAL_ORDERS_KEY = 'svk_local_orders';
export const ACTIVE_ORDER_KEY = 'svk_active_order';

export interface WalletTxn {
  id: string;
  title: string;
  date: string;
  amount: string;
  type: 'credit' | 'debit';
  icon: 'coins' | 'bag' | 'card';
}

export const DEFAULT_WALLET_BALANCE = 2500.0;

export const DEFAULT_WALLET_TRANSACTIONS: WalletTxn[] = [
  {
    id: '1',
    title: 'Cashback Received',
    date: 'May 18, 2026',
    amount: '+₹250.00',
    type: 'credit',
    icon: 'coins',
  },
  {
    id: '2',
    title: 'Payment to Order #SVK-8823',
    date: 'May 16, 2026',
    amount: '-₹990.00',
    type: 'debit',
    icon: 'bag',
  },
  {
    id: '3',
    title: 'Money Added via Card',
    date: 'May 10, 2026',
    amount: '+₹1,000.00',
    type: 'credit',
    icon: 'card',
  },
];

export interface DeliverySlotOption {
  id: 'express_10_15' | 'priority_25_35' | 'standard_45_60';
  title: string;
  subtitle: string;
  minMinutes: number;
  maxMinutes: number;
  fee: number;
  freeOver: number;
  badge: string;
  icon: 'zap' | 'navigationRider' | 'truck';
}

export const EXPRESS_DELIVERY_SLOTS: DeliverySlotOption[] = [
  {
    id: 'express_10_15',
    title: 'Lightning Express (10–15 mins)',
    subtitle: 'Nearest hub dispatch · Insulated cold-chain bag',
    minMinutes: 10,
    maxMinutes: 15,
    fee: 29,
    freeOver: 499,
    badge: 'FASTEST · MIN 10M',
    icon: 'zap',
  },
  {
    id: 'priority_25_35',
    title: 'Priority Flash (25–35 mins)',
    subtitle: 'Live courier telemetry · Dedicated express route',
    minMinutes: 25,
    maxMinutes: 35,
    fee: 15,
    freeOver: 299,
    badge: 'POPULAR',
    icon: 'navigationRider',
  },
  {
    id: 'standard_45_60',
    title: 'Guaranteed 1-Hour (45–60 mins)',
    subtitle: 'Guaranteed delivery within 1 hour max window',
    minMinutes: 45,
    maxMinutes: 60,
    fee: 0,
    freeOver: 0,
    badge: 'FREE · MAX 1 HR',
    icon: 'truck',
  },
];

export interface CheckoutAddress {
  id?: string;
  label: string;
  name?: string;
  phone?: string;
  line1: string;
  city: string;
  state?: string;
  pincode?: string;
  fullAddress: string;
  isCurrentLocation: boolean;
  latitude?: number;
  longitude?: number;
}

export interface TrackedOrderItem {
  id: number | string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  category?: string;
  unit?: string;
  variantLabel?: string | null;
}

export interface TrackedOrder {
  id: string;
  orderNumber: string;
  invoice_no: string;
  createdAt: string;
  status: string;
  StatusId: number;
  stageIndex: number; // 0 Confirmed, 1 Packed, 2 Out for Delivery, 3 Delivered
  items: TrackedOrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  totalAmount: number;
  address: CheckoutAddress;
  delivery: {
    slotId: DeliverySlotOption['id'];
    title: string;
    minMinutes: number;
    maxMinutes: number;
    etaTargetIso: string;
    instruction?: string;
  };
  payment: {
    methodType: 'card' | 'upi' | 'wallet' | 'cod';
    label: string;
    sublabel: string;
    transactionId: string;
    status: 'Paid' | 'Pay on Delivery';
    razorpayOrderId?: string;
  };
  customer?: {
    name?: string;
    phone?: string;
    email?: string;
  };
  rider: {
    name: string;
    phone: string;
    rating: string;
    deliveries: number;
    vehicle: string;
    avatarUrl: string;
  };
}

export const getWalletState = async (): Promise<{
  balance: number;
  transactions: WalletTxn[];
}> => {
  try {
    const [rawBal, rawTxns] = await Promise.all([
      getAsyncData(WALLET_BALANCE_KEY),
      getAsyncData(WALLET_TXNS_KEY),
    ]);
    const numericBal =
      typeof rawBal === 'number'
        ? rawBal
        : typeof rawBal === 'string' && !Number.isNaN(Number(rawBal))
        ? Number(rawBal)
        : DEFAULT_WALLET_BALANCE;
    const txns =
      Array.isArray(rawTxns) && rawTxns.length > 0
        ? rawTxns
        : DEFAULT_WALLET_TRANSACTIONS;
    return { balance: numericBal, transactions: txns };
  } catch {
    return {
      balance: DEFAULT_WALLET_BALANCE,
      transactions: DEFAULT_WALLET_TRANSACTIONS,
    };
  }
};

export const creditWalletBalance = async (
  amount: number,
  title = 'Instant Wallet Top-Up',
): Promise<{ balance: number; transactions: WalletTxn[] }> => {
  const current = await getWalletState();
  const safeAmt = Math.max(0, Number(amount) || 0);
  const nextBal = Number((current.balance + safeAmt).toFixed(2));
  const nextTxn: WalletTxn = {
    id: String(Date.now()),
    title,
    date: 'Just now',
    amount: `+₹${safeAmt.toFixed(2)}`,
    type: 'credit',
    icon: 'card',
  };
  const nextTxns = [nextTxn, ...current.transactions];
  await Promise.all([
    setAsyncData(WALLET_BALANCE_KEY, nextBal),
    setAsyncData(WALLET_TXNS_KEY, nextTxns),
  ]);
  return { balance: nextBal, transactions: nextTxns };
};

export const debitWalletBalance = async (
  amount: number,
  title: string,
): Promise<{
  ok: boolean;
  balance: number;
  transactions: WalletTxn[];
}> => {
  const current = await getWalletState();
  const safeAmt = Math.max(0, Number(amount) || 0);
  if (current.balance + 0.001 < safeAmt) {
    return {
      ok: false,
      balance: current.balance,
      transactions: current.transactions,
    };
  }
  const nextBal = Math.max(0, Number((current.balance - safeAmt).toFixed(2)));
  const nextTxn: WalletTxn = {
    id: String(Date.now()),
    title,
    date: 'Just now',
    amount: `-₹${safeAmt.toFixed(2)}`,
    type: 'debit',
    icon: 'bag',
  };
  const nextTxns = [nextTxn, ...current.transactions];
  await Promise.all([
    setAsyncData(WALLET_BALANCE_KEY, nextBal),
    setAsyncData(WALLET_TXNS_KEY, nextTxns),
  ]);
  return { ok: true, balance: nextBal, transactions: nextTxns };
};

export const computeSlotDeliveryFee = (
  slot: DeliverySlotOption,
  subtotal: number,
): number => {
  if (slot.fee === 0) return 0;
  if (slot.freeOver > 0 && subtotal >= slot.freeOver) return 0;
  return slot.fee;
};

export const formatEtaClockRange = (
  minMinutes: number,
  maxMinutes: number,
  baseDate: Date = new Date(),
): string => {
  const fmt = (mins: number) =>
    new Date(baseDate.getTime() + mins * 60000)
      .toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
      .toUpperCase();
  return `${fmt(minMinutes)} – ${fmt(maxMinutes)}`;
};

export const createAndPersistOrder = async (input: {
  items: TrackedOrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  totalAmount: number;
  address: CheckoutAddress;
  slot: DeliverySlotOption;
  deliveryInstruction?: string;
  payment: TrackedOrder['payment'];
}): Promise<TrackedOrder> => {
  const now = new Date();
  const randCode = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `SVK-${now.getFullYear()}-${randCode}`;
  const avgMins = Math.max(
    10,
    Math.min(60, Math.round((input.slot.minMinutes + input.slot.maxMinutes) / 2)),
  );
  const etaTargetIso = new Date(now.getTime() + avgMins * 60000).toISOString();

  const order: TrackedOrder = {
    id: String(now.getTime()),
    orderNumber,
    invoice_no: orderNumber,
    createdAt: now.toISOString(),
    status: 'Processing',
    StatusId: 27,
    stageIndex: 1, // Immediately confirmed & packing for express SLA
    items: input.items,
    subtotal: Number(input.subtotal.toFixed(2)),
    discountAmount: Number(input.discountAmount.toFixed(2)),
    couponCode: input.couponCode || undefined,
    deliveryFee: Number(input.deliveryFee.toFixed(2)),
    totalAmount: Number(input.totalAmount.toFixed(2)),
    address: input.address,
    delivery: {
      slotId: input.slot.id,
      title: input.slot.title,
      minMinutes: input.slot.minMinutes,
      maxMinutes: input.slot.maxMinutes,
      etaTargetIso,
      instruction: input.deliveryInstruction || 'Hand delivery with verification',
    },
    payment: input.payment,
    rider: {
      name: 'Arjun Karthik',
      phone: '+91 98400 72190',
      rating: '4.9',
      deliveries: 640,
      vehicle: 'SVK EV Express · TN-09-EV-4821',
      avatarUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=70',
    },
  };

  // Attempt optional backend sync without failing local order flow
  if ((globalThis as any)?.process?.env?.NODE_ENV !== 'test') {
    postData('/orders', {
      orderNumber: order.orderNumber,
      items: input.items.map(it => ({
        product_id: Number(it.id),
        quantity: it.quantity,
        price: it.price,
      })),
      total_amount: order.totalAmount,
      delivery_address: input.address.fullAddress,
      delivery_slot: input.slot.id,
      payment_method: input.payment.methodType,
    }).catch(() => {});
  }

  try {
    const rawOrders = await getAsyncData(LOCAL_ORDERS_KEY);
    const existingList: TrackedOrder[] = Array.isArray(rawOrders)
      ? rawOrders
      : [];
    const nextList = [order, ...existingList].slice(0, 30);
    await Promise.all([
      setAsyncData(LOCAL_ORDERS_KEY, nextList),
      setAsyncData(ACTIVE_ORDER_KEY, order),
    ]);
  } catch {
    // non-fatal local order cache note
  }

  return order;
};

export const getLocalOrders = async (): Promise<TrackedOrder[]> => {
  try {
    const raw = await getAsyncData(LOCAL_ORDERS_KEY);
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

export const getTrackedOrder = async (
  routeParams?: any,
): Promise<TrackedOrder | null> => {
  const targetNum =
    routeParams?.orderNumber ||
    routeParams?.order?.orderNumber ||
    routeParams?.orderId ||
    routeParams?.id;
  const localOrders = await getLocalOrders();
  const active = await getAsyncData(ACTIVE_ORDER_KEY);

  if (targetNum) {
    if (
      active &&
      typeof active === 'object' &&
      (String(active.orderNumber) === String(targetNum) ||
        String(active.id) === String(targetNum))
    ) {
      return active as TrackedOrder;
    }
    const found = localOrders.find(
      o =>
        String(o.orderNumber) === String(targetNum) ||
        String(o.id) === String(targetNum) ||
        String(o.invoice_no) === String(targetNum),
    );
    if (found) return found;
  }

  if (routeParams?.order && typeof routeParams.order === 'object') {
    const o = routeParams.order;
    if (o.orderNumber && o.address && o.delivery) {
      return o as TrackedOrder;
    }
  }

  if (active && typeof active === 'object' && active.orderNumber) {
    return active as TrackedOrder;
  }

  if (localOrders.length > 0) return localOrders[0];

  // Attempt remote lookup if authenticated (fetches full order + live payment details)
  try {
    const res = await getData('/orders');
    const data = res?.data?.data ?? res?.data ?? [];
    if (Array.isArray(data) && data.length > 0) {
      let apiOrder = targetNum
        ? data.find(
            (o: any) =>
              String(o.invoice_no || o.OrderNumber || o.id || o.Id) ===
              String(targetNum),
          ) || data[0]
        : data[0];
      if (apiOrder) {
        const remoteId = apiOrder.id ?? apiOrder.Id;
        if (remoteId != null) {
          const [detailRes, payRes] = await Promise.all([
            getData(`/orders/${encodeURIComponent(String(remoteId))}`).catch(() => null),
            getData(`/payments?order_id=${encodeURIComponent(String(remoteId))}`).catch(() => null),
          ]);
          const detailed = detailRes?.data?.data ?? detailRes?.data ?? null;
          if (detailed && typeof detailed === 'object' && !Array.isArray(detailed)) {
            apiOrder = { ...apiOrder, ...detailed };
          }
          const payList = payRes?.data?.data ?? payRes?.data ?? [];
          if (Array.isArray(payList) && payList.length > 0) {
            apiOrder = { ...apiOrder, __livePayment: payList[0] };
          }
        }

        const storedAddr = await getAsyncData('selected_delivery_address');
        const storedUserRaw = await getAsyncData('user');
        const sessionUser = storedUserRaw?.user || storedUserRaw || {};
        const livePay = apiOrder.__livePayment || apiOrder.Payments?.[0] || apiOrder.payment || null;

        const rawItems: any[] =
          apiOrder.items ?? apiOrder.OrderItems ?? apiOrder.orderItems ?? [];
        const mappedItems: TrackedOrderItem[] = Array.isArray(rawItems)
          ? rawItems.map((oi: any, idx: number) => ({
              id: oi.product_id ?? oi.ProductId ?? oi.id ?? idx,
              name:
                oi.product?.name ||
                oi.ProductTranslations?.[0]?.Name ||
                oi.Products?.ProductTranslation?.Name ||
                oi.ProductName ||
                oi.name ||
                `Item #${oi.product_id ?? oi.id ?? idx + 1}`,
              price: parseFloat(String(oi.price ?? oi.UnitPrice ?? oi.Price ?? 0)) || 0,
              quantity: Number(oi.quantity ?? oi.Quantity ?? oi.Qty ?? 1) || 1,
              image:
                oi.product?.image ||
                oi.ProductImage?.ImageName ||
                oi.Products?.ProductImages?.[0]?.ImagePath ||
                oi.image ||
                undefined,
            }))
          : [];

        const itemsSubtotal = mappedItems.reduce(
          (sum, it) => sum + it.price * it.quantity,
          0,
        );
        const numTotal =
          parseFloat(
            String(
              apiOrder.total ??
                apiOrder.total_amount ??
                apiOrder.Total ??
                apiOrder.TotalAmount ??
                apiOrder.grand_total ??
                livePay?.amount ??
                itemsSubtotal ??
                0,
            ),
          ) || itemsSubtotal;

        const rawPayMethod = String(
          livePay?.method ||
            livePay?.payment_method ||
            apiOrder.payment_method ||
            apiOrder.PaymentMethod ||
            '',
        ).toUpperCase();
        const isCod =
          rawPayMethod.includes('CASH') || rawPayMethod.includes('COD');
        const isRazorpay = rawPayMethod.includes('RAZORPAY');
        const isCard = rawPayMethod.includes('CARD');
        const isWallet = rawPayMethod.includes('WALLET');
        const resolvedMethodType: 'card' | 'upi' | 'wallet' | 'cod' = isCod
          ? 'cod'
          : isCard
          ? 'card'
          : isWallet
          ? 'wallet'
          : 'upi';
        const resolvedPayLabel = isRazorpay
          ? 'Razorpay Checkout'
          : isCod
          ? 'Cash on Delivery'
          : isCard
          ? 'Credit / Debit Card'
          : isWallet
          ? 'SVK Wallet'
          : rawPayMethod
          ? rawPayMethod
          : 'Online Payment';
        const rawPayStatus = String(
          livePay?.status || apiOrder.payment_status || '',
        ).toUpperCase();
        const isPaid =
          rawPayStatus === 'SUCCESS' ||
          rawPayStatus === 'PAID' ||
          rawPayStatus === 'VERIFIED' ||
          rawPayStatus === 'CAPTURED';

        const custName =
          apiOrder.receiver_name ||
          apiOrder.user?.name ||
          apiOrder.Users?.name ||
          sessionUser?.name ||
          'Customer';
        const custPhone =
          apiOrder.receiver_phone ||
          apiOrder.user?.mobilenumber ||
          apiOrder.Users?.mobilenumber ||
          sessionUser?.mobilenumber ||
          sessionUser?.phone ||
          '';
        const custEmail =
          apiOrder.receiver_email ||
          apiOrder.user?.email ||
          apiOrder.Users?.email ||
          sessionUser?.email ||
          '';

        const addrLine =
          apiOrder.delivery_address ||
          apiOrder.Address?.line1 ||
          storedAddr?.fullAddress ||
          storedAddr?.line1 ||
          'Delivery Address';
        const addrCity = apiOrder.Address?.city || storedAddr?.city || '';
        const addrPin = apiOrder.pincode || apiOrder.Address?.pincode || storedAddr?.pincode || '';

        const statusUpper = String(apiOrder.status || '').toUpperCase();
        const derivedStage =
          Number(apiOrder.StatusId) === 28 || statusUpper === 'DELIVERED'
            ? 3
            : statusUpper === 'OUT_FOR_DELIVERY'
            ? 2
            : statusUpper === 'PACKED' || statusUpper === 'PROCESSING'
            ? 1
            : 0;

        return {
          id: String(remoteId ?? Date.now()),
          orderNumber: String(
            apiOrder.invoice_no || apiOrder.OrderNumber || `SVK-${remoteId}`,
          ),
          invoice_no: String(
            apiOrder.invoice_no || apiOrder.OrderNumber || `SVK-${remoteId}`,
          ),
          createdAt: apiOrder.created_at || apiOrder.createdAt || new Date().toISOString(),
          status: apiOrder.status || 'Processing',
          StatusId: Number(apiOrder.StatusId ?? 27),
          stageIndex: derivedStage,
          items: mappedItems,
          subtotal: itemsSubtotal > 0 ? itemsSubtotal : numTotal,
          discountAmount: parseFloat(String(apiOrder.discount ?? apiOrder.DiscAmount ?? 0)) || 0,
          deliveryFee: parseFloat(String(apiOrder.delivery_fee ?? 0)) || 0,
          totalAmount: numTotal,
          customer: {
            name: String(custName),
            phone: String(custPhone),
            email: String(custEmail),
          },
          address: {
            label: storedAddr?.label || 'Delivery Address',
            line1: addrLine,
            city: addrCity,
            pincode: addrPin,
            fullAddress: [addrLine, addrPin].filter(Boolean).join(', '),
            isCurrentLocation: Boolean(storedAddr?.isCurrentLocation),
          },
          delivery: {
            slotId: 'priority_25_35',
            title: 'Priority Express (10–35 mins)',
            minMinutes: 10,
            maxMinutes: 35,
            etaTargetIso: new Date(Date.now() + 25 * 60000).toISOString(),
          },
          payment: {
            methodType: resolvedMethodType,
            label: resolvedPayLabel,
            sublabel: livePay?.gateway || rawPayStatus || (isCod ? 'Pay at Doorstep' : 'Verified'),
            transactionId: String(
              livePay?.transaction_id ||
                livePay?.razorpay_payment_id ||
                apiOrder.transaction_id ||
                apiOrder.invoice_no ||
                `ORD-${remoteId}`,
            ),
            status: isCod && !isPaid ? 'Pay on Delivery' : 'Paid',
            razorpayOrderId: livePay?.razorpay_order_id || undefined,
          },
          rider: {
            name: apiOrder.rider?.name || 'Arjun Karthik',
            phone: apiOrder.rider?.phone || '+91 98400 72190',
            rating: String(apiOrder.rider?.rating || '4.9'),
            deliveries: Number(apiOrder.rider?.deliveries || 640),
            vehicle: apiOrder.rider?.vehicle || 'SVK EV Express · TN-09-EV-4821',
            avatarUrl:
              apiOrder.rider?.avatarUrl ||
              'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=70',
          },
        };
      }
    }
  } catch {
    // fallback handled cleanly
  }

  return null;
};

export const advanceOrderStage = async (
  orderNumber: string,
  nextStageIndex: number,
): Promise<TrackedOrder | null> => {
  const orders = await getLocalOrders();
  const active = await getAsyncData(ACTIVE_ORDER_KEY);
  const clamped = Math.max(0, Math.min(3, nextStageIndex));
  const isDelivered = clamped === 3;

  const updateOne = (o: TrackedOrder): TrackedOrder => ({
    ...o,
    stageIndex: clamped,
    StatusId: isDelivered ? 28 : 27,
    status: isDelivered ? 'Delivered' : 'Processing',
  });

  let updatedOrder: TrackedOrder | null = null;
  const nextOrders = orders.map(o => {
    if (o.orderNumber === orderNumber || o.id === orderNumber) {
      updatedOrder = updateOne(o);
      return updatedOrder;
    }
    return o;
  });

  if (updatedOrder) {
    await setAsyncData(LOCAL_ORDERS_KEY, nextOrders);
  }
  if (
    active &&
    (active.orderNumber === orderNumber || active.id === orderNumber)
  ) {
    updatedOrder = updateOne(active);
    await setAsyncData(ACTIVE_ORDER_KEY, updatedOrder);
  }
  return updatedOrder;
};
