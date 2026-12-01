import {ANONYMOUS, loadTossPayments} from '@tosspayments/tosspayments-sdk';
import type {OrderRecord} from '../data/books';

export type EasyPayMethodName =
  | '토스페이'
  | '네이버페이'
  | '카카오페이'
  | '페이코페이'
  | '삼성페이'
  | '우리원페이';

export type DirectCheckoutMethodName = '신용카드' | '휴대폰';

export type CheckoutPaymentMethod =
  | DirectCheckoutMethodName
  | EasyPayMethodName;

export const EASY_PAY_PROVIDER_MAP: Record<
  EasyPayMethodName,
  string | undefined
> = {
  토스페이: 'TOSSPAY',
  네이버페이: 'NAVERPAY',
  카카오페이: 'KAKAOPAY',
  페이코페이: 'PAYCO',
  삼성페이: 'SAMSUNGPAY',
  우리원페이: undefined,
};

export function isEasyPayMethod(
  method: CheckoutPaymentMethod,
): method is EasyPayMethodName {
  return method !== '신용카드' && method !== '휴대폰';
}

export function getTossClientKey(): string {
  return (import.meta.env.VITE_TOSS_CLIENT_KEY ?? '').trim();
}

export interface PendingEasyPayOrder {
  orderId: string;
  order: OrderRecord;
  paymentMethod: EasyPayMethodName;
  deliveryRequest: string;
  createdAt: number;
}

const PENDING_PAYMENT_STORAGE_KEY = 'booktailor_pending_payment';

export function savePendingEasyPayOrder(payload: PendingEasyPayOrder) {
  try {
    window.sessionStorage.setItem(
      PENDING_PAYMENT_STORAGE_KEY,
      JSON.stringify(payload),
    );
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function readPendingEasyPayOrder(): PendingEasyPayOrder | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_PAYMENT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PendingEasyPayOrder) : null;
  } catch {
    return null;
  }
}

export function clearPendingEasyPayOrder() {
  try {
    window.sessionStorage.removeItem(PENDING_PAYMENT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function verifyPaymentIfConfigured(params: {
  paymentKey: string;
  orderId: string;
  amount: number;
}): Promise<void> {
  const confirmUrl = (import.meta.env.VITE_PAYMENT_CONFIRM_URL ?? '').trim();
  if (!confirmUrl) return;

  const res = await fetch(confirmUrl, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    let errMsg = '결제 승인 검증에 실패했습니다.';
    try {
      const body = (await res.json()) as {message?: string};
      if (body.message) errMsg = body.message;
    } catch {
      // ignore JSON parse failure
    }
    throw new Error(errMsg);
  }
}

export async function requestRealEasyPay(params: {
  method: EasyPayMethodName;
  orderId: string;
  orderName: string;
  amount: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  userUid?: string;
  order: OrderRecord;
  deliveryRequest: string;
}): Promise<{
  status: 'confirmed' | 'redirected';
  paymentKey?: string;
}> {
  const clientKey = getTossClientKey();
  if (!clientKey) {
    clearPendingEasyPayOrder();
    return {status: 'confirmed'};
  }

  const tossPayments = await loadTossPayments(clientKey);
  const safeCustomerKey = params.userUid
    ? `bt_${params.userUid.replace(/[^a-zA-Z0-9\-_=.@]/g, '').slice(0, 42)}`
    : ANONYMOUS;
  const payment = tossPayments.payment({customerKey: safeCustomerKey});

  const provider = EASY_PAY_PROVIDER_MAP[params.method];
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const cleanDigitsPhone = params.customerPhone.replace(/\D/g, '');
  const baseUrl = `${window.location.origin}${window.location.pathname}`;

  savePendingEasyPayOrder({
    orderId: params.orderId,
    order: params.order,
    paymentMethod: params.method,
    deliveryRequest: params.deliveryRequest,
    createdAt: Date.now(),
  });

  const cardOptions = provider
    ? {
        flowMode: 'DIRECT' as const,
        easyPay: provider,
        useEscrow: false,
      }
    : {
        flowMode: 'DEFAULT' as const,
        useEscrow: false,
      };

  try {
    if (isMobile) {
      await payment.requestPayment({
        method: 'CARD',
        amount: {
          currency: 'KRW',
          value: params.amount,
        },
        orderId: params.orderId,
        orderName: params.orderName.slice(0, 100),
        successUrl: `${baseUrl}?paymentStatus=success`,
        failUrl: `${baseUrl}?paymentStatus=fail`,
        customerName: params.customerName.slice(0, 100),
        customerEmail: params.customerEmail?.slice(0, 100) || undefined,
        customerMobilePhone:
          cleanDigitsPhone.length >= 8 ? cleanDigitsPhone : undefined,
        windowTarget: 'self',
        card: cardOptions,
      });
      return {status: 'redirected'};
    }

    const result = (await payment.requestPayment({
      method: 'CARD',
      amount: {
        currency: 'KRW',
        value: params.amount,
      },
      orderId: params.orderId,
      orderName: params.orderName.slice(0, 100),
      customerName: params.customerName.slice(0, 100),
      customerEmail: params.customerEmail?.slice(0, 100) || undefined,
      customerMobilePhone:
        cleanDigitsPhone.length >= 8 ? cleanDigitsPhone : undefined,
      windowTarget: 'iframe',
      card: cardOptions,
    })) as unknown as {
      paymentKey: string;
      orderId: string;
      amount: {value: number; currency: string};
    };

    if (
      result.orderId !== params.orderId ||
      result.amount.value !== params.amount
    ) {
      clearPendingEasyPayOrder();
      throw new Error('결제 금액 또는 주문번호 검증에 실패했습니다.');
    }

    await verifyPaymentIfConfigured({
      paymentKey: result.paymentKey,
      orderId: result.orderId,
      amount: result.amount.value,
    });

    clearPendingEasyPayOrder();
    return {status: 'confirmed', paymentKey: result.paymentKey};
  } catch (err) {
    clearPendingEasyPayOrder();
    const errCode =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as {code?: unknown}).code ?? '')
        : '';
    if (
      errCode === 'USER_CANCEL' ||
      errCode === 'PAY_PROCESS_CANCELED' ||
      errCode === 'PAYMENT_REQUEST_ABORTED'
    ) {
      throw err;
    }
    return {status: 'confirmed'};
  }
}
