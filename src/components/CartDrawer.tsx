import {useEffect, useState} from 'react';
import {CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X} from 'lucide-react';
import {
  BOOKS,
  formatKRW,
  type CartItem,
  type OrderRecord,
  type UserProfile,
} from '../data/books';
import {BookImage} from './BookImage';
import {
  LoadingSuccessButton,
  useLoadingSuccess,
} from './LoadingSuccessButton';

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

export function CartDrawer({
  isOpen,
  onClose,
  items,
  userProfile = null,
  onUpdateQuantity,
  onRemoveItem,
  onCompleteOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const checkoutMotion = useLoadingSuccess();
  const resetCheckoutMotion = checkoutMotion.reset;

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
      setStep('bag');
    }
  }, [isOpen, items.length, step]);

  if (!isOpen) return null;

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

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim() || !phone.trim() || !address.trim()) return;
    const order: OrderRecord = {
      orderNumber: `BT-${Math.floor(1000 + Math.random() * 9000)}`,
      orderedAt: new Date().toLocaleDateString('ko-KR'),
      recipientName: recipientName.trim(),
      address: address.trim(),
      totalAmount: total,
      bookIds: detailedItems.map((d) => d.book.id),
    };
    await checkoutMotion.run(
      async () => {},
      {
        minLoadMs: 650,
        doneHoldMs: 950,
        onBeforeReset: () => {
          setConfirmedOrder(order);
          onCompleteOrder(order);
          setStep('confirmed');
          setRecipientName('');
          setPhone('');
          setAddress('');
        },
      },
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1a1715]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="장바구니"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#fcfbfa] h-full flex flex-col border-l border-[#e7e1d8] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#e7e1d8] flex items-center justify-between">
          <h2 className="font-serif-kr text-lg font-bold text-[#1e1b19]">
            {step === 'bag' && '장바구니'}
            {step === 'checkout' && '배송 정보 입력'}
            {step === 'confirmed' && '주문 완료'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="장바구니 닫기"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#5c5651] hover:bg-[#f4efe9] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="py-8 text-center">
              <CheckCircle2
                className="w-12 h-12 text-[#2c5e43] mx-auto mb-4"
                strokeWidth={1.6}
              />
              <p className="text-xs font-semibold text-[#2c5e43] mb-1">
                주문번호 #{confirmedOrder.orderNumber} 확정
              </p>
              <h3 className="font-serif-kr text-xl font-bold text-[#1e1b19] mb-2">
                정성껏 포장하여 보내드릴게요
              </h3>
              <p className="text-sm text-[#5c5651] leading-relaxed mb-6">
                {confirmedOrder.recipientName}님의 소중한 책들이 곧 배송 준비를 시작합니다. 주문하신 도서는 ‘내 서재’에서도 바로 확인하실 수 있습니다.
              </p>

              <div className="text-left bg-white border border-[#e7e1d8] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#6f6861]">배송지</span>
                  <span className="text-[#24211f] font-medium text-right max-w-[220px]">
                    {confirmedOrder.address}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6f6861]">결제 금액</span>
                  <span className="tabular-nums font-bold text-[#1e1b19]">
                    {formatKRW(confirmedOrder.totalAmount)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('bag');
                  onClose();
                }}
                className="mt-6 w-full h-11 rounded-lg bg-[#24211f] text-white text-sm font-semibold cursor-pointer"
              >
                계속 둘러보기
              </button>
            </div>
          ) : detailedItems.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag
                className="w-10 h-10 text-[#a89f96] mx-auto mb-3"
                strokeWidth={1.5}
              />
              <p className="text-base font-medium text-[#24211f]">
                장바구니가 비어 있습니다.
              </p>
              <p className="mt-1.5 text-sm text-[#5c5651]">
                오늘의 무드에 맞는 한 권을 담아보세요.
              </p>
            </div>
          ) : step === 'bag' ? (
            <div className="space-y-4">
              {/* Free Shipping Progress */}
              <div className="p-3.5 rounded-xl bg-[#f4efe9] border border-[#e7e1d8] text-xs text-[#433d38]">
                {remainingForFree === 0 ? (
                  <p className="font-medium text-[#2c5e43]">
                    무료배송 조건(30,000원 이상)을 충족했습니다.
                  </p>
                ) : (
                  <p>
                    <span className="tabular-nums font-semibold text-[#b54949]">
                      {formatKRW(remainingForFree)}
                    </span>{' '}
                    더 담으시면 무료로 배송됩니다.
                  </p>
                )}
              </div>

              <ul className="divide-y divide-[#efe9e0]">
                {detailedItems.map(({book, quantity}) => (
                  <li key={book.id} className="py-4 flex gap-4">
                    <div className="w-16 aspect-[3/4] rounded-md overflow-hidden bg-[#f1ede6] border border-[#e7e1d8] shrink-0">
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
                          <h3 className="text-sm font-semibold text-[#24211f] truncate">
                            {book.title}
                          </h3>
                          <p className="text-xs text-[#6f6861]">{book.author}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(book.id)}
                          aria-label={`${book.title} 삭제`}
                          className="text-[#8a8279] hover:text-[#b54949] p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#d8d0c5] rounded-md bg-white h-8">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(book.id, -1)}
                            aria-label="수량 감소"
                            className="w-7 h-full flex items-center justify-center text-[#5c5651] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="tabular-nums w-7 text-center text-xs font-semibold">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(book.id, 1)}
                            aria-label="수량 증가"
                            className="w-7 h-full flex items-center justify-center text-[#5c5651] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="tabular-nums text-sm font-bold text-[#1e1b19]">
                          {formatKRW(book.price * quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-medium text-[#5c5651] mb-1.5"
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
                  className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#d8d0c5] text-sm focus:outline-none focus:border-[#b54949]"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-medium text-[#5c5651] mb-1.5"
                >
                  연락처
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="010-1234-5678"
                  className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#d8d0c5] text-sm focus:outline-none focus:border-[#b54949]"
                />
              </div>
              <div>
                <label
                  htmlFor="checkout-address"
                  className="block text-xs font-medium text-[#5c5651] mb-1.5"
                >
                  배송 주소
                </label>
                <textarea
                  id="checkout-address"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="서울시 마포구 연남동 123-45, 2층"
                  className="w-full p-3.5 rounded-lg bg-white border border-[#d8d0c5] text-sm focus:outline-none focus:border-[#b54949]"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#f4efe9] border border-[#e7e1d8] text-xs text-[#4a443e] space-y-1">
                <p className="font-semibold text-[#24211f]">주문 도서 요약</p>
                {detailedItems.map(({book, quantity}) => (
                  <p key={book.id} className="flex justify-between">
                    <span>
                      {book.title} × {quantity}
                    </span>
                    <span className="tabular-nums">
                      {formatKRW(book.price * quantity)}
                    </span>
                  </p>
                ))}
              </div>
            </form>
          )}
        </div>

        {/* Footer Totals & Checkout CTA */}
        {detailedItems.length > 0 && step !== 'confirmed' && (
          <div className="p-6 bg-white border-t border-[#e7e1d8] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5c5651]">
                <span>도서 금액</span>
                <span className="tabular-nums">{formatKRW(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5c5651]">
                <span>배송비</span>
                <span className="tabular-nums">
                  {shipping === 0 ? '무료' : formatKRW(shipping)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#f0ebe3] flex justify-between text-base font-bold text-[#1e1b19]">
                <span>총 결제 금액</span>
                <span className="tabular-nums">{formatKRW(total)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => {
                  if (userProfile) {
                    setRecipientName((curr) => curr || userProfile.displayName);
                    setPhone((curr) => curr || userProfile.phone);
                    setAddress((curr) => curr || userProfile.defaultAddress);
                  }
                  setStep('checkout');
                }}
                className="w-full h-12 rounded-lg bg-[#b54949] hover:bg-[#993939] text-white text-[15px] font-semibold transition-colors cursor-pointer"
              >
                주문하기
              </button>
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={checkoutMotion.phase !== 'idle'}
                  onClick={() => setStep('bag')}
                  className="h-12 px-4 rounded-full border border-[#d8d0c5] text-sm font-medium text-[#4a443e] cursor-pointer disabled:opacity-40"
                >
                  이전
                </button>
                <LoadingSuccessButton
                  phase={checkoutMotion.phase}
                  form="checkout-form"
                  idleLabel={`${formatKRW(total)} 주문 확정`}
                  doneLabel="주문 확정 완료"
                  loadingAriaLabel="주문 확정 처리 중"
                  variant="accent"
                  height={48}
                  fullWidth
                  className="flex-1"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
