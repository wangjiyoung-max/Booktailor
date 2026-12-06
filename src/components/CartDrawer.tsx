import {useEffect, useRef, useState} from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  BOOKS,
  formatKRW,
  type CartItem,
  type OrderRecord,
  type UserProfile,
} from '../data/books';
import {
  isEasyPayMethod,
  requestRealEasyPay,
  type CheckoutPaymentMethod,
} from '../lib/payments';
import {BookImage} from './BookImage';
import {
  LoadingSuccessButton,
  useLoadingSuccess,
} from './LoadingSuccessButton';
import {
  ReadingStatusDropdown,
  type ReadingStatusOption,
} from './ReadingStatusDropdown';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  userProfile?: UserProfile | null;
  onUpdateQuantity: (bookId: string, delta: number) => void;
  onRemoveItem: (bookId: string) => void;
  onCompleteOrder: (order: OrderRecord) => void;
}

const FREE_SHIPPING_THRESHOLD = 30000;
const SHIPPING_FEE = 3000;

type DeliveryRequestValue =
  | '문앞에 놓아주세요'
  | '경비실에 맡겨주세요'
  | '배송 전 연락주세요'
  | '파손위험상품이니 배송시 주의해주세요';

const DELIVERY_REQUEST_OPTIONS: ReadingStatusOption<DeliveryRequestValue>[] = [
  {value: '문앞에 놓아주세요', label: '문앞에 놓아주세요'},
  {value: '경비실에 맡겨주세요', label: '경비실에 맡겨주세요'},
  {value: '배송 전 연락주세요', label: '배송 전 연락주세요'},
  {
    value: '파손위험상품이니 배송시 주의해주세요',
    label: '파손위험상품이니 배송시 주의해주세요',
  },
];

const PAYMENT_METHODS: readonly CheckoutPaymentMethod[] = [
  '신용카드',
  '휴대폰',
  '토스페이',
  '네이버페이',
  '카카오페이',
  '페이코페이',
  '삼성페이',
  '우리원페이',
];

function sanitizePhoneDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 11);
}

function sanitizeRoadBase(raw: string): string {
  return raw.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ0-9\s]/g, '');
}

function sanitizeLotNumber(raw: string): string {
  const cleaned = raw.replace(/[^0-9-]/g, '').replace(/^-+/, '');
  const parts = cleaned.split('-');
  if (parts.length <= 1) return parts[0].slice(0, 5);
  return `${parts[0].slice(0, 5)}-${parts.slice(1).join('').slice(0, 5)}`;
}

function splitKoreanAddress(fullAddress: string): {
  base: string;
  lot: string;
} {
  const trimmed = fullAddress.trim();
  if (!trimmed) return {base: '', lot: ''};
  const match = trimmed.match(/^(.*?)\s+(\d+(?:-\d+)?)(?:[,\s].*)?$/);
  if (match) {
    return {
      base: sanitizeRoadBase(match[1]).trim(),
      lot: sanitizeLotNumber(match[2]),
    };
  }
  return {base: sanitizeRoadBase(trimmed).trim(), lot: ''};
}

const stepVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 44 : -44,
    opacity: 0,
    scale: 0.985,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (dir: number) => ({
    x: dir > 0 ? -44 : 44,
    opacity: 0,
    scale: 0.985,
  }),
};

export function CartDrawer({
  isOpen,
  onClose,
  items,
  userProfile = null,
  onUpdateQuantity,
  onRemoveItem,
  onCompleteOrder,
}: CartDrawerProps) {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState<'bag' | 'checkout' | 'payment' | 'confirmed'>(
    'bag',
  );
  const [stepDirection, setStepDirection] = useState(1);
  const [openCycle, setOpenCycle] = useState(0);
  const prevOpenRef = useRef(false);

  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [roadAddress, setRoadAddress] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [deliveryRequest, setDeliveryRequest] =
    useState<DeliveryRequestValue>('문앞에 놓아주세요');
  const [paymentMethod, setPaymentMethod] =
    useState<CheckoutPaymentMethod>('신용카드');
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);

  const [confirmedOrder, setConfirmedOrder] = useState<
    | (OrderRecord & {
        paymentMethod: CheckoutPaymentMethod;
        deliveryRequest: string;
      })
    | null
  >(null);
  const checkoutMotion = useLoadingSuccess();
  const resetCheckoutMotion = checkoutMotion.reset;

  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setOpenCycle((c) => c + 1);
      setFormError(null);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      resetCheckoutMotion();
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, resetCheckoutMotion]);

  useEffect(() => {
    if (isOpen && step === 'confirmed' && items.length > 0) {
      setStepDirection(-1);
      setStep('bag');
    }
  }, [isOpen, items.length, step]);

  const detailedItems = items
    .map((item) => {
      const book = BOOKS.find((b) => b.id === item.bookId);
      return book ? {book, quantity: item.quantity} : null;
    })
    .filter((entry): entry is {book: (typeof BOOKS)[number]; quantity: number} =>
      Boolean(entry),
    );

  const subtotal = detailedItems.reduce(
    (sum, entry) => sum + entry.book.price * entry.quantity,
    0,
  );
  const shipping =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingProgressPct = Math.min(
    100,
    Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100),
  );

  const goToStep = (
    nextStep: 'bag' | 'checkout' | 'payment' | 'confirmed',
    direction: number,
  ) => {
    setStepDirection(direction);
    setFormError(null);
    setStep(nextStep);
  };

  const handleShippingNext = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = recipientName.trim();
    const cleanPhone = sanitizePhoneDigits(phone);
    const cleanRoad = sanitizeRoadBase(roadAddress).trim();
    const cleanLot = sanitizeLotNumber(lotNumber).replace(/-$/, '');

    if (!cleanName) {
      setFormError('받으실 분 성함을 입력해 주세요.');
      return;
    }
    if (cleanPhone.length < 9) {
      setFormError('연락처는 숫자만 9~11자리로 입력해 주세요.');
      return;
    }
    if (!cleanRoad) {
      setFormError('기본 주소(시·구·도로명 또는 동)를 입력해 주세요.');
      return;
    }
    if (!/^\d+(?:-\d+)?$/.test(cleanLot)) {
      setFormError('지번은 숫자와 하이픈(-) 형식으로 입력해 주세요. (예: 123-45)');
      return;
    }

    setRecipientName(cleanName);
    setPhone(cleanPhone);
    setRoadAddress(cleanRoad);
    setLotNumber(cleanLot);
    setAgreedPrivacy(false);
    goToStep('payment', 1);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedPrivacy) {
      setFormError('개인정보 수집 및 이용 안내에 동의해 주세요.');
      return;
    }

    setFormError(null);
    const fullAddress = `${roadAddress.trim()} ${lotNumber.trim()}`;
    const orderNumber = `BT-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const orderName =
      detailedItems.length > 1
        ? `${detailedItems[0].book.title} 외 ${detailedItems.length - 1}권`
        : (detailedItems[0]?.book.title ?? '북테이어 도서 주문');

    const order: OrderRecord = {
      orderNumber,
      orderedAt: new Date().toLocaleDateString('ko-KR'),
      recipientName: recipientName.trim(),
      address: fullAddress,
      totalAmount: total,
      bookIds: detailedItems.map((d) => d.book.id),
    };

    const chosenMethod = paymentMethod;
    const chosenRequest = deliveryRequest;

    if (isEasyPayMethod(chosenMethod)) {
      let redirected = false;
      try {
        await checkoutMotion.run(
          async () => {
            const res = await requestRealEasyPay({
              method: chosenMethod,
              orderId: orderNumber,
              orderName,
              amount: total,
              customerName: recipientName.trim(),
              customerPhone: phone,
              customerEmail: userProfile?.email,
              userUid: userProfile?.uid,
              order,
              deliveryRequest: chosenRequest,
            });
            if (res.status === 'redirected') {
              redirected = true;
            }
          },
          {
            minLoadMs: 550,
            doneHoldMs: 900,
            onBeforeReset: () => {
              if (redirected) return;
              setConfirmedOrder({
                ...order,
                paymentMethod: chosenMethod,
                deliveryRequest: chosenRequest,
              });
              onCompleteOrder(order);
              goToStep('confirmed', 1);
              setRecipientName('');
              setPhone('');
              setRoadAddress('');
              setLotNumber('');
              setAgreedPrivacy(false);
            },
          },
        );
      } catch (err) {
        resetCheckoutMotion();
        setFormError(
          err instanceof Error
            ? err.message
            : '간편결제 요청 중 오류가 발생했습니다. 다시 시도해 주세요.',
        );
      }
      return;
    }

    // Standard direct payment (신용카드, 휴대폰)
    await checkoutMotion.run(
      async () => {},
      {
        minLoadMs: 650,
        doneHoldMs: 950,
        onBeforeReset: () => {
          setConfirmedOrder({
            ...order,
            paymentMethod: chosenMethod,
            deliveryRequest: chosenRequest,
          });
          onCompleteOrder(order);
          goToStep('confirmed', 1);
          setRecipientName('');
          setPhone('');
          setRoadAddress('');
          setLotNumber('');
          setAgreedPrivacy(false);
        },
      },
    );
  };

  const springStepTransition = reduceMotion
    ? {duration: 0}
    : {type: 'spring' as const, stiffness: 300, damping: 26, mass: 0.85};

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cart-backdrop"
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={reduceMotion ? {duration: 0} : {duration: 0.2}}
          className="fixed inset-0 z-50 flex justify-end bg-[#23324f]/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="장바구니"
          onClick={onClose}
        >
          <motion.div
            key="cart-panel"
            initial={reduceMotion ? {x: 0} : {x: '100%'}}
            animate={{x: 0}}
            exit={reduceMotion ? {x: 0} : {x: '100%'}}
            transition={
              reduceMotion
                ? {duration: 0}
                : {type: 'spring', stiffness: 340, damping: 32, mass: 0.9}
            }
            className="w-full max-w-md bg-[#f3ecdd] h-[100dvh] flex flex-col border-l border-[#c4b393] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 sm:px-6 py-4 sm:py-5 bg-[#fcf9f2] border-b border-[#c4b393] flex items-center justify-between shrink-0">
              <div className="overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.h2
                    key={step}
                    initial={
                      reduceMotion ? {opacity: 1} : {opacity: 0, y: 10}
                    }
                    animate={{opacity: 1, y: 0}}
                    exit={
                      reduceMotion ? {opacity: 0} : {opacity: 0, y: -10}
                    }
                    transition={
                      reduceMotion
                        ? {duration: 0}
                        : {type: 'spring', stiffness: 360, damping: 28}
                    }
                    className="font-serif-kr text-lg font-bold text-[#23324f]"
                  >
                    {step === 'bag' && '장바구니'}
                    {step === 'checkout' && '배송 정보 입력'}
                    {step === 'payment' && '주문서 확인 및 결제'}
                    {step === 'confirmed' && '주문 완료'}
                  </motion.h2>
                </AnimatePresence>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="장바구니 닫기"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-[#4a5a78] hover:bg-[#e2d5bb] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="relative flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
              {step === 'confirmed' && confirmedOrder ? (
                <AnimatePresence mode="popLayout" initial={false} custom={stepDirection}>
                  <motion.div
                    key="step-confirmed"
                    custom={stepDirection}
                    variants={stepVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={springStepTransition}
                    className="py-8 text-center"
                  >
                    <CheckCircle2
                      className="w-12 h-12 text-[#2c5e43] mx-auto mb-4"
                      strokeWidth={1.6}
                    />
                    <p className="text-xs font-semibold text-[#2c5e43] mb-1">
                      주문번호 #{confirmedOrder.orderNumber} 확정
                    </p>
                    <h3 className="font-serif-kr text-xl font-bold text-[#23324f] mb-2">
                      정성껏 포장하여 보내드릴게요
                    </h3>
                    <p className="text-sm text-[#4a5a78] leading-relaxed mb-6">
                      {confirmedOrder.recipientName}님의 소중한 책들이 곧 배송 준비를 시작합니다. 주문하신 도서는 ‘내 서재’에서도 바로 확인하실 수 있습니다.
                    </p>

                    <div className="text-left bg-[#fcf9f2] border border-[#c4b393] rounded-xl p-4 space-y-2.5 text-sm">
                      <div className="flex justify-between gap-3">
                        <span className="text-[#4a5a78] shrink-0">배송지</span>
                        <span className="text-[#23324f] font-medium text-right">
                          {confirmedOrder.address}
                        </span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-[#4a5a78] shrink-0">요청사항</span>
                        <span className="text-[#23324f] text-right text-xs">
                          {confirmedOrder.deliveryRequest}
                        </span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span className="text-[#4a5a78] shrink-0">결제수단</span>
                        <span className="text-[#23324f] font-medium">
                          {confirmedOrder.paymentMethod}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[#d3c4a7] flex justify-between">
                        <span className="text-[#4a5a78]">최종 결제금액</span>
                        <span className="tabular-nums font-bold text-[#23324f]">
                          {formatKRW(confirmedOrder.totalAmount)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        goToStep('bag', -1);
                        onClose();
                      }}
                      className="mt-6 w-full h-11 rounded-lg bg-[#435a86] hover:bg-[#33476d] text-[#fcf9f2] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      계속 둘러보기
                    </button>
                  </motion.div>
                </AnimatePresence>
              ) : detailedItems.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag
                    className="w-10 h-10 text-[#667591] mx-auto mb-3"
                    strokeWidth={1.5}
                  />
                  <p className="text-base font-medium text-[#23324f]">
                    장바구니가 비어 있습니다.
                  </p>
                  <p className="mt-1.5 text-sm text-[#4a5a78]">
                    오늘의 무드에 맞는 한 권을 담아보세요.
                  </p>
                </div>
              ) : (
                <AnimatePresence mode="popLayout" initial={false} custom={stepDirection}>
                  {step === 'bag' && (
                    <motion.div
                      key="step-bag"
                      custom={stepDirection}
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={springStepTransition}
                      className="space-y-4"
                    >
                      {/* Free Shipping Progress Gauge */}
                      <div className="p-4 rounded-xl bg-[#dce3ef] border border-[#9aa9c7] space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          {remainingForFree === 0 ? (
                            <p className="font-semibold text-[#2c5e43]">
                              무료배송 조건을 충족했습니다!
                            </p>
                          ) : (
                            <p className="text-[#23324f]">
                              <span className="tabular-nums font-semibold text-[#b84f27]">
                                {formatKRW(remainingForFree)}
                              </span>{' '}
                              더 담으시면 무료 배송
                            </p>
                          )}
                          <span className="tabular-nums text-[11px] font-semibold text-[#4a5a78] shrink-0">
                            {shippingProgressPct}%
                          </span>
                        </div>

                        <div
                          role="progressbar"
                          aria-label="무료 배송까지 남은 금액 게이지"
                          aria-valuemin={0}
                          aria-valuemax={FREE_SHIPPING_THRESHOLD}
                          aria-valuenow={Math.min(
                            subtotal,
                            FREE_SHIPPING_THRESHOLD,
                          )}
                          className="h-2.5 w-full rounded-full bg-[#435a86]/20 overflow-hidden"
                        >
                          <motion.div
                            key={openCycle}
                            initial={
                              reduceMotion
                                ? {width: `${shippingProgressPct}%`}
                                : {width: '0%'}
                            }
                            animate={{width: `${shippingProgressPct}%`}}
                            transition={
                              reduceMotion
                                ? {duration: 0}
                                : {
                                    type: 'spring',
                                    stiffness: 175,
                                    damping: 18,
                                    mass: 0.9,
                                    delay: 0.14,
                                  }
                            }
                            className={`h-full rounded-full ${
                              remainingForFree === 0
                                ? 'bg-[#2c5e43]'
                                : 'bg-[#d66f45]'
                            }`}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#4a5a78] tabular-nums">
                          <span>현재 {formatKRW(subtotal)}</span>
                          <span>
                            무료 배송 기준 {formatKRW(FREE_SHIPPING_THRESHOLD)}
                          </span>
                        </div>
                      </div>

                      <ul className="divide-y divide-[#d3c4a7]">
                        {detailedItems.map(({book, quantity}) => (
                          <li key={book.id} className="py-4 flex gap-4">
                            <div className="w-16 aspect-[3/4] rounded-md overflow-hidden bg-[#e2d5bb] border border-[#c4b393] shrink-0">
                              <BookImage
                                src={book.coverImage}
                                alt={book.title}
                                title={book.title}
                                tone={book.coverTone}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h3 className="text-sm font-semibold text-[#23324f] truncate">
                                    {book.title}
                                  </h3>
                                  <p className="text-xs text-[#4a5a78]">
                                    {book.author}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(book.id)}
                                  aria-label={`${book.title} 삭제`}
                                  className="text-[#667591] hover:text-[#b84f27] p-1 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="mt-3 flex items-center justify-between">
                                <div className="inline-flex items-center border border-[#c4b393] rounded-md bg-[#fcf9f2] h-8">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(book.id, -1)}
                                    aria-label="수량 감소"
                                    className="w-7 h-full flex items-center justify-center text-[#4a5a78] cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="tabular-nums w-7 text-center text-xs font-semibold text-[#23324f]">
                                    {quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(book.id, 1)}
                                    aria-label="수량 증가"
                                    className="w-7 h-full flex items-center justify-center text-[#4a5a78] cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <span className="tabular-nums text-sm font-bold text-[#23324f]">
                                  {formatKRW(book.price * quantity)}
                                </span>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}

                  {step === 'checkout' && (
                    <motion.form
                      key="step-checkout"
                      id="checkout-form"
                      custom={stepDirection}
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={springStepTransition}
                      onSubmit={handleShippingNext}
                      className="space-y-4"
                    >
                      <div>
                        <label
                          htmlFor="checkout-name"
                          className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                        >
                          받으실 분 성함
                        </label>
                        <input
                          id="checkout-name"
                          type="text"
                          required
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder="홍길동"
                          className="w-full h-11 px-3.5 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="checkout-phone"
                            className="block text-xs font-medium text-[#4a5a78]"
                          >
                            연락처
                          </label>
                          <span className="text-[11px] text-[#667591]">
                            숫자만 입력
                          </span>
                        </div>
                        <input
                          id="checkout-phone"
                          type="tel"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={11}
                          required
                          value={phone}
                          onChange={(e) =>
                            setPhone(sanitizePhoneDigits(e.target.value))
                          }
                          placeholder="01012345678"
                          className="tabular-nums w-full h-11 px-3.5 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label
                            htmlFor="checkout-road-address"
                            className="block text-xs font-medium text-[#4a5a78]"
                          >
                            배송 주소 (도로명 · 지번)
                          </label>
                          <span className="text-[11px] text-[#667591]">
                            지번은 숫자·‘-’만 입력
                          </span>
                        </div>
                        <div className="grid grid-cols-12 gap-2">
                          <input
                            id="checkout-road-address"
                            type="text"
                            required
                            value={roadAddress}
                            onChange={(e) =>
                              setRoadAddress(sanitizeRoadBase(e.target.value))
                            }
                            placeholder="서울시 마포구 연남로"
                            aria-label="도로명 또는 동 주소"
                            className="col-span-7 h-11 px-3 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                          />
                          <input
                            id="checkout-lot-number"
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9-]*"
                            required
                            value={lotNumber}
                            onChange={(e) =>
                              setLotNumber(sanitizeLotNumber(e.target.value))
                            }
                            placeholder="123-45"
                            aria-label="지번 번호"
                            className="col-span-5 tabular-nums h-11 px-3 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                          />
                        </div>
                      </div>

                      {formError && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-[#b84f27] bg-[#fae8df] border border-[#d66f45]/45 rounded-lg px-3 py-2"
                        >
                          {formError}
                        </p>
                      )}

                      <div className="p-4 rounded-xl bg-[#e2d5bb] border border-[#c4b393] text-xs text-[#4a5a78] space-y-1">
                        <p className="font-semibold text-[#23324f]">
                          담긴 도서 ({detailedItems.length}종)
                        </p>
                        {detailedItems.map(({book, quantity}) => (
                          <p key={book.id} className="flex justify-between gap-2">
                            <span className="truncate">
                              {book.title} × {quantity}
                            </span>
                            <span className="tabular-nums shrink-0">
                              {formatKRW(book.price * quantity)}
                            </span>
                          </p>
                        ))}
                      </div>
                    </motion.form>
                  )}

                  {step === 'payment' && (
                    <motion.form
                      key="step-payment"
                      id="payment-form"
                      custom={stepDirection}
                      variants={stepVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={springStepTransition}
                      onSubmit={handlePaymentSubmit}
                      className="space-y-5 pb-4"
                    >
                      {/* 1. Order Sheet (Ordered Books) */}
                      <section
                        aria-labelledby="payment-order-sheet-heading"
                        className="bg-[#fcf9f2] border border-[#c4b393] rounded-xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <h3
                            id="payment-order-sheet-heading"
                            className="text-xs font-semibold text-[#23324f]"
                          >
                            주문서
                          </h3>
                          <span className="tabular-nums text-[11px] text-[#4a5a78]">
                            총 {detailedItems.reduce((s, d) => s + d.quantity, 0)}권
                          </span>
                        </div>
                        <ul className="divide-y divide-[#d3c4a7]">
                          {detailedItems.map(({book, quantity}) => (
                            <li
                              key={book.id}
                              className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3"
                            >
                              <div className="w-10 aspect-[3/4] rounded overflow-hidden bg-[#e2d5bb] border border-[#c4b393] shrink-0">
                                <BookImage
                                  src={book.coverImage}
                                  alt={book.title}
                                  title={book.title}
                                  tone={book.coverTone}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-[#23324f] truncate">
                                  {book.title}
                                </p>
                                <p className="text-[11px] text-[#4a5a78] truncate">
                                  {book.author} · {quantity}권
                                </p>
                              </div>
                              <span className="tabular-nums text-xs font-bold text-[#23324f] shrink-0">
                                {formatKRW(book.price * quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </section>

                      {/* 2. Read-only Shipping Information */}
                      <section
                        aria-labelledby="payment-shipping-info-heading"
                        className="bg-[#e2d5bb]/85 border border-[#c4b393] rounded-xl p-4 space-y-2.5"
                      >
                        <h3
                          id="payment-shipping-info-heading"
                          className="text-xs font-semibold text-[#23324f]"
                        >
                          배송 정보
                        </h3>
                        <dl className="space-y-1.5 text-xs">
                          <div className="flex justify-between gap-3">
                            <dt className="text-[#4a5a78] shrink-0">
                              받으실 분
                            </dt>
                            <dd className="text-[#23324f] font-medium text-right">
                              {recipientName}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt className="text-[#4a5a78] shrink-0">연락처</dt>
                            <dd className="tabular-nums text-[#23324f] font-medium text-right">
                              {phone}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt className="text-[#4a5a78] shrink-0">
                              배송 주소
                            </dt>
                            <dd className="text-[#23324f] font-medium text-right">
                              {roadAddress.trim()} {lotNumber.trim()}
                            </dd>
                          </div>
                        </dl>
                      </section>

                      {/* 3. Delivery Request (Spring Dropdown) */}
                      <section className="space-y-1.5">
                        <label
                          htmlFor="delivery-request-select"
                          className="block text-xs font-semibold text-[#23324f]"
                        >
                          배송요청사항
                        </label>
                        <ReadingStatusDropdown
                          id="delivery-request-select"
                          ariaLabel="배송요청사항 선택"
                          options={DELIVERY_REQUEST_OPTIONS}
                          value={deliveryRequest}
                          onChange={(next) => setDeliveryRequest(next)}
                          height={42}
                          rowHeight={40}
                          fullWidth
                        />
                      </section>

                      {/* 4. Final Payment Amount Summary */}
                      <section className="bg-[#fcf9f2] border border-[#c4b393] rounded-xl p-4 space-y-2 text-xs">
                        <h3 className="font-semibold text-[#23324f]">
                          최종 결제금액
                        </h3>
                        <div className="flex justify-between text-[#4a5a78]">
                          <span>도서 금액</span>
                          <span className="tabular-nums">
                            {formatKRW(subtotal)}
                          </span>
                        </div>
                        <div className="flex justify-between text-[#4a5a78]">
                          <span>배송비</span>
                          <span className="tabular-nums">
                            {shipping === 0 ? '무료' : formatKRW(shipping)}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-[#d3c4a7] flex justify-between text-sm font-bold text-[#23324f]">
                          <span>총 결제 금액</span>
                          <span className="tabular-nums text-[#b84f27]">
                            {formatKRW(total)}
                          </span>
                        </div>
                      </section>

                      {/* 5. Payment Method */}
                      <section className="space-y-2">
                        <h3 className="text-xs font-semibold text-[#23324f]">
                          결제수단
                        </h3>
                        <div
                          role="radiogroup"
                          aria-label="결제수단 선택"
                          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                        >
                          {PAYMENT_METHODS.map((method) => {
                            const active = paymentMethod === method;
                            return (
                              <button
                                key={method}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => {
                                  setPaymentMethod(method);
                                  setFormError(null);
                                }}
                                className={`h-10 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                  active
                                    ? 'bg-[#fae8df] border-[#d66f45] text-[#b84f27] font-semibold'
                                    : 'bg-[#fcf9f2] border-[#c4b393] text-[#23324f] hover:border-[#d66f45]/70'
                                }`}
                              >
                                {method}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[11px] text-[#4a5a78]">
                          {isEasyPayMethod(paymentMethod)
                            ? `${paymentMethod} 결제로 주문이 진행됩니다.`
                            : `${paymentMethod} 일반 결제로 주문이 확정됩니다.`}
                        </p>
                      </section>

                      {/* 6. Privacy Collection & Usage Agreement */}
                      <section className="bg-[#fcf9f2] border border-[#c4b393] rounded-xl p-4 space-y-3">
                        <h3 className="text-xs font-semibold text-[#23324f]">
                          개인정보 수집 및 이용 안내
                        </h3>
                        <div className="text-[11px] leading-relaxed text-[#4a5a78] bg-[#f3ecdd] border border-[#d3c4a7] rounded-lg p-3 space-y-1">
                          <p>
                            · 수집 항목: 수령인 성함, 연락처, 배송 주소, 결제 정보
                          </p>
                          <p>
                            · 이용 목적: 도서 주문 처리, 배송 및 주문 확인 안내
                          </p>
                          <p>
                            · 보유 기간: 전자상거래 등에서의 소비자보호에 관한 법률 등 관계 법령에 따라 5년간 보관 후 파기
                          </p>
                        </div>
                        <label
                          htmlFor="privacy-agree-checkbox"
                          className="flex items-center gap-2.5 cursor-pointer select-none"
                        >
                          <input
                            id="privacy-agree-checkbox"
                            type="checkbox"
                            checked={agreedPrivacy}
                            onChange={(e) => {
                              setAgreedPrivacy(e.target.checked);
                              if (e.target.checked) setFormError(null);
                            }}
                            className="w-4 h-4 accent-[#d66f45] rounded cursor-pointer"
                          />
                          <span className="text-xs font-medium text-[#23324f]">
                            개인정보 수집 및 이용 안내에 동의합니다{' '}
                            <span className="text-[#b84f27]">(필수)</span>
                          </span>
                        </label>
                      </section>

                      {formError && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-[#b84f27] bg-[#fae8df] border border-[#d66f45]/45 rounded-lg px-3 py-2"
                        >
                          {formError}
                        </p>
                      )}
                    </motion.form>
                  )}
                </AnimatePresence>
              )}
            </div>

            {/* Footer Totals & Checkout CTA */}
            {detailedItems.length > 0 && step !== 'confirmed' && (
              <div className="p-4 sm:p-6 bg-[#fcf9f2] border-t border-[#c4b393] space-y-3 sm:space-y-4 shrink-0">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#4a5a78]">
                    <span>도서 금액</span>
                    <span className="tabular-nums">{formatKRW(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#4a5a78]">
                    <span>배송비</span>
                    <span className="tabular-nums">
                      {shipping === 0 ? '무료' : formatKRW(shipping)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#d3c4a7] flex justify-between text-base font-bold text-[#23324f]">
                    <span>총 결제 금액</span>
                    <span className="tabular-nums">{formatKRW(total)}</span>
                  </div>
                </div>

                <AnimatePresence mode="popLayout" initial={false}>
                  {step === 'bag' && (
                    <motion.div
                      key="footer-bag"
                      initial={
                        reduceMotion ? {opacity: 1} : {opacity: 0, y: 8}
                      }
                      animate={{opacity: 1, y: 0}}
                      exit={reduceMotion ? {opacity: 0} : {opacity: 0, y: -8}}
                      transition={
                        reduceMotion
                          ? {duration: 0}
                          : {type: 'spring', stiffness: 360, damping: 28}
                      }
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (userProfile) {
                            setRecipientName(
                              (curr) => curr || userProfile.displayName,
                            );
                            setPhone(
                              (curr) =>
                                curr || sanitizePhoneDigits(userProfile.phone),
                            );
                            if (
                              !roadAddress &&
                              !lotNumber &&
                              userProfile.defaultAddress
                            ) {
                              const parsed = splitKoreanAddress(
                                userProfile.defaultAddress,
                              );
                              setRoadAddress(parsed.base);
                              setLotNumber(parsed.lot);
                            }
                          }
                          goToStep('checkout', 1);
                        }}
                        className="w-full h-12 rounded-lg bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-[15px] font-semibold transition-colors cursor-pointer"
                      >
                        주문하기
                      </button>
                    </motion.div>
                  )}

                  {step === 'checkout' && (
                    <motion.div
                      key="footer-checkout"
                      initial={
                        reduceMotion ? {opacity: 1} : {opacity: 0, y: 8}
                      }
                      animate={{opacity: 1, y: 0}}
                      exit={reduceMotion ? {opacity: 0} : {opacity: 0, y: -8}}
                      transition={
                        reduceMotion
                          ? {duration: 0}
                          : {type: 'spring', stiffness: 360, damping: 28}
                      }
                      className="flex items-center gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => goToStep('bag', -1)}
                        className="h-12 px-4 rounded-full border border-[#c4b393] text-sm font-medium text-[#4a5a78] hover:border-[#23324f] hover:text-[#23324f] transition-colors cursor-pointer"
                      >
                        이전
                      </button>
                      <button
                        type="submit"
                        form="checkout-form"
                        className="flex-1 h-12 rounded-full bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-[15px] font-semibold transition-colors cursor-pointer"
                      >
                        주문서 확인 및 결제
                      </button>
                    </motion.div>
                  )}

                  {step === 'payment' && (
                    <motion.div
                      key="footer-payment"
                      initial={
                        reduceMotion ? {opacity: 1} : {opacity: 0, y: 8}
                      }
                      animate={{opacity: 1, y: 0}}
                      exit={reduceMotion ? {opacity: 0} : {opacity: 0, y: -8}}
                      transition={
                        reduceMotion
                          ? {duration: 0}
                          : {type: 'spring', stiffness: 360, damping: 28}
                      }
                      className="space-y-2"
                    >
                      {!agreedPrivacy && (
                        <p className="text-[11px] text-center text-[#667591]">
                          개인정보 수집 및 이용 안내에 동의하면 결제를 진행할 수 있습니다.
                        </p>
                      )}
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={checkoutMotion.phase !== 'idle'}
                          onClick={() => goToStep('checkout', -1)}
                          className="h-12 px-4 rounded-full border border-[#c4b393] text-sm font-medium text-[#4a5a78] hover:border-[#23324f] hover:text-[#23324f] transition-colors cursor-pointer disabled:opacity-40"
                        >
                          이전
                        </button>
                        <LoadingSuccessButton
                          phase={checkoutMotion.phase}
                          form="payment-form"
                          disabled={!agreedPrivacy}
                          idleLabel={`${formatKRW(total)} 결제하기`}
                          doneLabel="결제 완료"
                          loadingAriaLabel="결제 처리 중"
                          variant="accent"
                          height={48}
                          fullWidth
                          className="flex-1"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
