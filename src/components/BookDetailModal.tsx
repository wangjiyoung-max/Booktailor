import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Bookmark,
  Minus,
  Pencil,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {
  formatKRW,
  type Book,
  type BookReview,
  type BookshelfEntry,
  type BookshelfStatus,
  type UserProfile,
} from '../data/books';
import {BookImage} from './BookImage';
import {LikeBurstButton} from './LikeBurstButton';
import {
  LoadingSuccessButton,
  useLoadingSuccess,
} from './LoadingSuccessButton';
import {
  MODAL_READING_STATUS_OPTIONS,
  ReadingStatusDropdown,
  type ModalReadingStatusValue,
} from './ReadingStatusDropdown';
import {SpringCategoryBar} from './SpringCategoryBar';
import {formatLocalDateKey, parseFinishedDateKey} from '../lib/date';

type PreviewTabId = 'synopsis' | 'excerpt' | 'toc';

const PREVIEW_TAB_ITEMS: readonly {id: PreviewTabId; label: string}[] = [
  {id: 'synopsis', label: '책 소개'},
  {id: 'excerpt', label: '본문 한 문장'},
  {id: 'toc', label: '목차 미리보기'},
];

interface BookDetailModalProps {
  book: Book | null;
  onClose: () => void;
  onAddToCart: (bookId: string, quantity: number) => void;
  bookshelfEntry: BookshelfEntry | null;
  onUpdateBookshelf: (
    bookId: string,
    status: BookshelfStatus,
    finishedAt?: string,
  ) => Promise<void>;
  onRemoveBookshelf: (bookId: string) => Promise<void>;
  userProfile: UserProfile | null;
  onRequestAuth: () => void;
  reviews: BookReview[];
  onCreateReview: (bookId: string, rating: number, comment: string) => Promise<void>;
  onUpdateReview: (reviewId: string, rating: number, comment: string) => Promise<void>;
  onDeleteReview: (reviewId: string) => Promise<void>;
  isLiked: boolean;
  likeCount: number;
  onToggleLike: (bookId: string) => void;
}

export function BookDetailModal({
  book,
  onClose,
  onAddToCart,
  bookshelfEntry,
  onUpdateBookshelf,
  onRemoveBookshelf,
  userProfile,
  onRequestAuth,
  reviews,
  onCreateReview,
  onUpdateReview,
  onDeleteReview,
  isLiked,
  likeCount,
  onToggleLike,
}: BookDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [activePreviewTab, setActivePreviewTab] =
    useState<PreviewTabId>('synopsis');
  const [tabDirection, setTabDirection] = useState<1 | -1>(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // New review composer state (always ready for registering a new review)
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Per-review inline edit & delete state
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [inlineRating, setInlineRating] = useState(5);
  const [inlineHoverRating, setInlineHoverRating] = useState(0);
  const [inlineComment, setInlineComment] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [isSavingInline, setIsSavingInline] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  const [guestStatusResetTick, setGuestStatusResetTick] = useState(0);
  const addedTimerRef = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();
  const reviewMotion = useLoadingSuccess();
  const resetReviewMotion = reviewMotion.reset;

  useEffect(() => {
    setQuantity(1);
    setActivePreviewTab('synopsis');
    setTabDirection(1);
    setAddedFeedback(false);
    setRating(5);
    setHoverRating(0);
    setComment('');
    setReviewError(null);
    setEditingReviewId(null);
    setInlineError(null);
    setIsSavingInline(false);
    setDeletingReviewId(null);
    resetReviewMotion();
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
      addedTimerRef.current = null;
    }
  }, [book?.id, resetReviewMotion]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!book) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [book, onClose]);

  if (!book) return null;

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : null;

  const handleAdd = () => {
    onAddToCart(book.id, quantity);
    setAddedFeedback(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
      addedTimerRef.current = null;
    }, 1600);
  };

  const handleShelfAction = async (status: ModalReadingStatusValue) => {
    if (status === 'none') {
      if (bookshelfEntry) {
        await onRemoveBookshelf(book.id);
      }
      return;
    }
    if (!userProfile) {
      setGuestStatusResetTick((t) => t + 1);
      onRequestAuth();
      return;
    }
    await onUpdateBookshelf(
      book.id,
      status,
      status === 'completed' ? formatLocalDateKey(new Date()) : '',
    );
  };

  const handlePreviewTabChange = (nextTab: PreviewTabId) => {
    if (nextTab === activePreviewTab) return;
    const currentIdx = PREVIEW_TAB_ITEMS.findIndex(
      (item) => item.id === activePreviewTab,
    );
    const nextIdx = PREVIEW_TAB_ITEMS.findIndex((item) => item.id === nextTab);
    setTabDirection(nextIdx >= currentIdx ? 1 : -1);
    setActivePreviewTab(nextTab);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onRequestAuth();
      return;
    }
    if (comment.trim().length < 2) {
      setReviewError('리뷰 내용을 2자 이상 작성해 주세요.');
      return;
    }

    setReviewError(null);
    try {
      await reviewMotion.run(
        async () => {
          await onCreateReview(book.id, rating, comment.trim());
        },
        {minLoadMs: 650, doneHoldMs: 1550},
      );
      setComment('');
      setRating(5);
      setHoverRating(0);
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : '리뷰 저장 중 오류가 발생했습니다.',
      );
    }
  };

  const startInlineEdit = (rev: BookReview) => {
    setInlineRating(rev.rating);
    setInlineHoverRating(0);
    setInlineComment(rev.comment);
    setInlineError(null);
    setEditingReviewId(rev.id);
  };

  const handleInlineSave = async (e: React.FormEvent, reviewId: string) => {
    e.preventDefault();
    if (!userProfile) {
      onRequestAuth();
      return;
    }
    if (inlineComment.trim().length < 2) {
      setInlineError('리뷰 내용을 2자 이상 작성해 주세요.');
      return;
    }
    setInlineError(null);
    setIsSavingInline(true);
    try {
      await onUpdateReview(reviewId, inlineRating, inlineComment.trim());
      setEditingReviewId(null);
    } catch (err) {
      setInlineError(
        err instanceof Error ? err.message : '리뷰 수정 중 오류가 발생했습니다.',
      );
    } finally {
      setIsSavingInline(false);
    }
  };

  const handleDeleteReviewById = async (reviewId: string) => {
    if (deletingReviewId) return;
    setDeletingReviewId(reviewId);
    try {
      await onDeleteReview(reviewId);
      if (editingReviewId === reviewId) {
        setEditingReviewId(null);
      }
    } finally {
      setDeletingReviewId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#23324f]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-book-title"
      onClick={onClose}
    >
      <div
        className="bg-[#f3ecdd] border border-[#c4b393] rounded-2xl w-full max-w-4xl max-h-[92dvh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 bg-[#f3ecdd]/95 backdrop-blur-sm border-b border-[#c4b393]">
          <div className="flex items-center gap-2 text-xs text-[#4a5a78] min-w-0 truncate">
            <span className="truncate font-semibold text-[#b84f27]">{book.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{book.publisher}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">{book.publishedYear}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="도서 상세 닫기"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#4a5a78] hover:text-[#23324f] hover:bg-[#e2d5bb] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45]"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-4 sm:p-8 lg:p-10 space-y-8 sm:space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
            {/* Left: Cover & Publishing Specs */}
            <div className="md:col-span-5">
              <div className="w-48 sm:w-56 md:w-full mx-auto aspect-[3/4] rounded-xl overflow-hidden border border-[#c4b393] bg-[#e2d5bb]">
                <BookImage
                  src={book.coverImage}
                  alt={`${book.title} 표지`}
                  title={book.title}
                  tone={book.coverTone}
                  className="w-full h-full object-cover"
                />
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-2 py-3.5 px-4 rounded-xl bg-[#e2d5bb] border border-[#c4b393] text-center">
                <div>
                  <dt className="text-[11px] text-[#4a5a78]">분량</dt>
                  <dd className="tabular-nums text-xs font-semibold text-[#23324f] mt-0.5">
                    {book.pages}쪽
                  </dd>
                </div>
                <div className="border-x border-[#c4b393]">
                  <dt className="text-[11px] text-[#4a5a78]">제본</dt>
                  <dd className="text-xs font-semibold text-[#23324f] mt-0.5">
                    {book.binding}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#4a5a78]">출판사</dt>
                  <dd className="text-xs font-semibold text-[#23324f] mt-0.5 truncate px-1">
                    {book.publisher}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right: Contiguous Purchase & Editorial Module */}
            <div className="md:col-span-7 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="pdp-book-title"
                  className="font-serif-kr text-2xl sm:text-3xl font-bold text-[#23324f] text-balance"
                >
                  {book.title}
                </h2>
                {averageRating !== null ? (
                  <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#23324f]">
                    <Star className="w-4 h-4 text-[#b87a28] fill-[#b87a28]" />
                    <span className="tabular-nums">{averageRating.toFixed(1)}</span>
                    <span className="tabular-nums text-xs font-normal text-[#4a5a78]">
                      ({reviews.length}개의 리뷰)
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-[#667591]">아직 리뷰가 없습니다</span>
                )}
              </div>

              <p className="mt-1.5 text-sm text-[#4a5a78]">{book.author} 지음</p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="tabular-nums text-2xl font-bold text-[#23324f]">
                    {formatKRW(book.price)}
                  </span>
                  <span className="tabular-nums text-sm text-[#667591] line-through">
                    {formatKRW(book.originalPrice)}
                  </span>
                </div>

                <LikeBurstButton
                  liked={isLiked}
                  count={likeCount}
                  onToggle={() => onToggleLike(book.id)}
                  resetKey={book.id}
                />
              </div>

              {/* Curator Note */}
              <div className="mt-5 p-4 rounded-xl bg-[#dce3ef] border border-[#9aa9c7]">
                <p className="text-xs font-semibold text-[#435a86] mb-1">
                  북테이어 큐레이터 노트
                </p>
                <p className="text-sm text-[#23324f] leading-relaxed">
                  {book.curatorNote}
                </p>
              </div>

              {/* Editorial Reading Tabs with Spring Motion */}
              <div className="mt-6">
                <SpringCategoryBar
                  ariaLabel="도서 미리보기 탭"
                  items={PREVIEW_TAB_ITEMS}
                  value={activePreviewTab}
                  onChange={handlePreviewTabChange}
                />

                <div className="mt-4 min-h-[104px] text-sm text-[#23324f] leading-relaxed overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    {activePreviewTab === 'synopsis' && (
                      <motion.div
                        key={`synopsis-${book.id}`}
                        initial={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, x: tabDirection * 18}
                        }
                        animate={{opacity: 1, x: 0}}
                        exit={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, x: -tabDirection * 14}
                        }
                        transition={{
                          type: 'spring',
                          stiffness: 440,
                          damping: 30,
                          mass: 0.7,
                        }}
                      >
                        <p>{book.synopsis}</p>
                      </motion.div>
                    )}

                    {activePreviewTab === 'excerpt' && (
                      <motion.div
                        key={`excerpt-${book.id}`}
                        initial={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, x: tabDirection * 18, scale: 0.98}
                        }
                        animate={{opacity: 1, x: 0, scale: 1}}
                        exit={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, x: -tabDirection * 14, scale: 0.98}
                        }
                        transition={{
                          type: 'spring',
                          stiffness: 440,
                          damping: 30,
                          mass: 0.7,
                        }}
                      >
                        <blockquote className="font-serif-kr italic text-[15px] text-[#23324f] p-4 rounded-xl bg-[#fcf9f2] border border-[#c4b393] leading-relaxed">
                          “{book.excerpt}”
                        </blockquote>
                      </motion.div>
                    )}

                    {activePreviewTab === 'toc' && (
                      <motion.div
                        key={`toc-${book.id}`}
                        initial={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, x: tabDirection * 18}
                        }
                        animate={{opacity: 1, x: 0}}
                        exit={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, x: -tabDirection * 14}
                        }
                        transition={{
                          type: 'spring',
                          stiffness: 440,
                          damping: 30,
                          mass: 0.7,
                        }}
                      >
                        <ul className="space-y-1.5 text-sm text-[#23324f]">
                          {book.toc.map((chapter, idx) => (
                            <motion.li
                              key={chapter}
                              initial={
                                reduceMotion ? false : {opacity: 0, y: 6}
                              }
                              animate={{opacity: 1, y: 0}}
                              transition={{
                                type: 'spring',
                                stiffness: 460,
                                damping: 28,
                                delay: reduceMotion ? 0 : idx * 0.03,
                              }}
                              className="flex items-center gap-2.5 py-1 border-b border-[#d3c4a7] last:border-none"
                            >
                              <span className="tabular-nums text-xs font-semibold text-[#435a86] w-5">
                                0{idx + 1}
                              </span>
                              <span>{chapter}</span>
                            </motion.li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Purchase Controls */}
              <div className="mt-6 pt-5 border-t border-[#c4b393] flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-[#c4b393] rounded-lg bg-[#fcf9f2] h-11">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="수량 줄이기"
                    className="w-10 h-full flex items-center justify-center text-[#4a5a78] hover:text-[#23324f] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="tabular-nums w-9 text-center text-sm font-semibold text-[#23324f]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="수량 늘리기"
                    className="w-10 h-full flex items-center justify-center text-[#4a5a78] hover:text-[#23324f] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <motion.button
                  type="button"
                  onClick={handleAdd}
                  whileTap={reduceMotion ? undefined : {scale: 0.96}}
                  animate={
                    reduceMotion
                      ? undefined
                      : addedFeedback
                        ? {scale: [0.94, 1]}
                        : {scale: 1}
                  }
                  transition={{
                    scale: {type: 'spring', stiffness: 500, damping: 14, mass: 0.65},
                  }}
                  className={`flex-1 min-w-[160px] h-11 px-5 rounded-lg inline-flex items-center justify-center overflow-hidden text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] focus-visible:ring-offset-2 ${
                    addedFeedback
                      ? 'bg-[#2c5e43] text-[#fcf9f2] shadow-[0_4px_12px_rgba(44,94,67,0.22)]'
                      : 'bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2]'
                  }`}
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    {addedFeedback ? (
                      <motion.span
                        key="modal-added"
                        initial={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, y: 12, scale: 0.88}
                        }
                        animate={{opacity: 1, y: 0, scale: 1}}
                        exit={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, y: -12, scale: 0.88}
                        }
                        transition={{type: 'spring', stiffness: 520, damping: 24}}
                        className="inline-flex items-center gap-2"
                      >
                        <motion.svg
                          viewBox="0 0 16 16"
                          className="w-4 h-4 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <motion.path
                            d="M3.2 8.5 6.4 11.6 12.8 4.8"
                            initial={
                              reduceMotion ? {pathLength: 1} : {pathLength: 0}
                            }
                            animate={{pathLength: 1}}
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 26,
                              delay: 0.04,
                            }}
                          />
                        </motion.svg>
                        <span>장바구니에 담겼습니다</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="modal-idle"
                        initial={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, y: 12, scale: 0.92}
                        }
                        animate={{opacity: 1, y: 0, scale: 1}}
                        exit={
                          reduceMotion
                            ? {opacity: 0}
                            : {opacity: 0, y: -12, scale: 0.92}
                        }
                        transition={{type: 'spring', stiffness: 460, damping: 26}}
                        className="inline-flex items-center gap-2"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>
                          장바구니 담기 · {formatKRW(book.price * quantity)}
                        </span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>

              {/* My Bookshelf & Reading Status Controls */}
              <div className="mt-4 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label
                    htmlFor="pdp-reading-status"
                    className="text-xs font-medium text-[#4a5a78] inline-flex items-center gap-1"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>독서 상태:</span>
                  </label>
                  <ReadingStatusDropdown
                    key={`${book.id}-${guestStatusResetTick}`}
                    id="pdp-reading-status"
                    ariaLabel={`${book.title} 독서 상태`}
                    options={MODAL_READING_STATUS_OPTIONS}
                    value={bookshelfEntry?.status ?? 'none'}
                    onChange={(nextStatus) => void handleShelfAction(nextStatus)}
                    height={38}
                    rowHeight={38}
                    className="w-[186px]"
                  />
                </div>

                {bookshelfEntry?.status === 'completed' && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4a5a78]">
                    <label
                      htmlFor="pdp-finished-date"
                      className="font-medium text-[#4a5a78]"
                    >
                      완독일 (독서 달력 반영):
                    </label>
                    <input
                      id="pdp-finished-date"
                      type="date"
                      value={
                        parseFinishedDateKey(
                          bookshelfEntry.finishedAt,
                          bookshelfEntry.updatedAtMs,
                        ) ?? formatLocalDateKey(new Date())
                      }
                      onChange={(e) => {
                        if (e.target.value) {
                          void onUpdateBookshelf(
                            book.id,
                            'completed',
                            e.target.value,
                          );
                        }
                      }}
                      className="tabular-nums h-8 px-2.5 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-xs text-[#23324f] focus:outline-none focus:border-[#d66f45]"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Book Reviews & Rating Section */}
          <section
            aria-labelledby="pdp-reviews-heading"
            className="pt-8 border-t border-[#c4b393]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <h3
                  id="pdp-reviews-heading"
                  className="font-serif-kr text-lg sm:text-xl font-bold text-[#23324f]"
                >
                  독자 별점 및 한 줄 리뷰
                </h3>
                <p className="text-xs text-[#4a5a78] mt-0.5">
                  {averageRating !== null
                    ? `평균 평점 ${averageRating.toFixed(1)} / 5.0 · 총 ${reviews.length}개의 리뷰`
                    : '이 책의 첫 번째 독자 리뷰를 남겨보세요.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-start">
              {/* Left: Review Submission Form */}
              <div className="md:col-span-5 bg-[#fcf9f2] border border-[#c4b393] rounded-xl p-5">
                {userProfile ? (
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#23324f]">
                        새 리뷰 작성하기
                      </span>
                      <span className="text-xs text-[#4a5a78]">
                        {userProfile.displayName}
                      </span>
                    </div>

                    {/* 1-5 Star Picker */}
                    <div
                      className="flex items-center gap-1"
                      role="radiogroup"
                      aria-label="별점 선택"
                    >
                      {[1, 2, 3, 4, 5].map((starValue) => {
                        const active = (hoverRating || rating) >= starValue;
                        return (
                          <button
                            key={starValue}
                            type="button"
                            role="radio"
                            aria-checked={rating === starValue}
                            aria-label={`${starValue}점`}
                            onMouseEnter={() => setHoverRating(starValue)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setRating(starValue)}
                            className="p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] rounded"
                          >
                            <Star
                              className={`w-6 h-6 transition-colors ${
                                active
                                  ? 'text-[#b87a28] fill-[#b87a28]'
                                  : 'text-[#d3c4a7]'
                              }`}
                            />
                          </button>
                        );
                      })}
                      <span className="ml-2 tabular-nums text-sm font-semibold text-[#23324f]">
                        {rating}.0
                      </span>
                    </div>

                    <div>
                      <label htmlFor="book-review-input" className="sr-only">
                        짧은 리뷰 작성
                      </label>
                      <textarea
                        id="book-review-input"
                        rows={3}
                        maxLength={400}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="이 책을 읽고 느낀 여운이나 추천 이유를 짧게 남겨주세요. (2~400자)"
                        className="w-full p-3 rounded-lg bg-[#f3ecdd] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                      />
                    </div>

                    {reviewError && (
                      <p className="text-xs text-[#b84f27]">{reviewError}</p>
                    )}

                    <LoadingSuccessButton
                      phase={reviewMotion.phase}
                      idleLabel="리뷰 등록"
                      doneLabel="등록 완료"
                      loadingAriaLabel="리뷰 저장 중"
                      variant="dark"
                      height={40}
                      fullWidth
                    />
                  </form>
                ) : (
                  <div className="py-4 text-center space-y-3">
                    <p className="text-sm font-medium text-[#23324f]">
                      이 책에 대한 별점과 리뷰를 남겨보세요
                    </p>
                    <p className="text-xs text-[#4a5a78]">
                      로그인 후 1~5점 별점과 짧은 서평을 작성할 수 있습니다.
                    </p>
                    <button
                      type="button"
                      onClick={onRequestAuth}
                      className="px-4 py-2.5 rounded-lg bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-xs font-semibold cursor-pointer"
                    >
                      로그인하고 리뷰 쓰기
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Recent Reviews List */}
              <div className="md:col-span-7 space-y-3">
                {reviews.length === 0 ? (
                  <div className="bg-[#fcf9f2] border border-[#c4b393] rounded-xl p-6 text-sm text-[#4a5a78]">
                    아직 등록된 독자 리뷰가 없습니다. 첫 번째 문장을 남겨주세요.
                  </div>
                ) : (
                  <AnimatePresence initial={false}>
                    {reviews.map((rev) => {
                      const isMine = Boolean(
                        userProfile && rev.uid === userProfile.uid,
                      );
                      const isEditingThis = isMine && editingReviewId === rev.id;
                      const isDeletingThis = deletingReviewId === rev.id;

                      return (
                        <motion.article
                          key={rev.id}
                          layout
                          initial={
                            reduceMotion
                              ? {opacity: 0}
                              : {opacity: 0, y: 10, scale: 0.98}
                          }
                          animate={{opacity: 1, y: 0, scale: 1}}
                          exit={
                            reduceMotion
                              ? {opacity: 0}
                              : {opacity: 0, y: -8, scale: 0.96}
                          }
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 30,
                          }}
                          className={`bg-[#fcf9f2] border rounded-xl p-4 transition-colors ${
                            isEditingThis
                              ? 'border-[#d66f45] shadow-[0_4px_14px_rgba(214,111,69,0.14)]'
                              : isMine
                                ? 'border-[#9aa9c7]'
                                : 'border-[#c4b393]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-xs font-semibold text-[#23324f] truncate">
                                {rev.authorName}
                              </span>
                              {isMine && (
                                <span className="px-1.5 py-0.5 rounded bg-[#435a86]/12 text-[10px] font-semibold text-[#435a86] shrink-0">
                                  내 리뷰
                                </span>
                              )}
                              <span aria-hidden="true" className="text-[#c4b393]">
                                ·
                              </span>
                              <span className="tabular-nums text-xs text-[#4a5a78] shrink-0">
                                {rev.updatedAtLabel}
                              </span>
                            </div>

                            <div className="flex items-center gap-2.5">
                              {!isEditingThis && (
                                <div
                                  className="flex items-center gap-0.5"
                                  aria-label={`평점 ${rev.rating}점`}
                                >
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <Star
                                      key={n}
                                      className={`w-3.5 h-3.5 ${
                                        n <= rev.rating
                                          ? 'text-[#b87a28] fill-[#b87a28]'
                                          : 'text-[#d3c4a7]'
                                      }`}
                                    />
                                  ))}
                                </div>
                              )}

                              {isMine && (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isDeletingThis || isSavingInline}
                                    onClick={() =>
                                      isEditingThis
                                        ? setEditingReviewId(null)
                                        : startInlineEdit(rev)
                                    }
                                    aria-label={
                                      isEditingThis
                                        ? '리뷰 수정 취소'
                                        : '내 리뷰 수정'
                                    }
                                    title={isEditingThis ? '수정 취소' : '수정'}
                                    className={`w-7 h-7 inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer disabled:opacity-40 ${
                                      isEditingThis
                                        ? 'border-[#d66f45] bg-[#fae8df] text-[#b84f27]'
                                        : 'border-[#c4b393] text-[#4a5a78] hover:text-[#23324f] hover:border-[#435a86] hover:bg-[#e2d5bb]/80'
                                    }`}
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeletingThis || isSavingInline}
                                    onClick={() =>
                                      void handleDeleteReviewById(rev.id)
                                    }
                                    aria-label="내 리뷰 삭제"
                                    title="삭제"
                                    className="w-7 h-7 inline-flex items-center justify-center rounded-md border border-[#c4b393] text-[#4a5a78] hover:text-[#b84f27] hover:border-[#d66f45]/70 hover:bg-[#fae8df] transition-colors cursor-pointer disabled:opacity-40"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {isEditingThis ? (
                            <form
                              onSubmit={(e) => void handleInlineSave(e, rev.id)}
                              className="mt-2 space-y-3"
                            >
                              <div
                                className="flex items-center gap-1"
                                role="radiogroup"
                                aria-label="수정할 별점 선택"
                              >
                                {[1, 2, 3, 4, 5].map((starValue) => {
                                  const active =
                                    (inlineHoverRating || inlineRating) >=
                                    starValue;
                                  return (
                                    <button
                                      key={starValue}
                                      type="button"
                                      role="radio"
                                      aria-checked={inlineRating === starValue}
                                      aria-label={`${starValue}점`}
                                      onMouseEnter={() =>
                                        setInlineHoverRating(starValue)
                                      }
                                      onMouseLeave={() => setInlineHoverRating(0)}
                                      onClick={() => setInlineRating(starValue)}
                                      className="p-0.5 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45]"
                                    >
                                      <Star
                                        className={`w-5 h-5 transition-colors ${
                                          active
                                            ? 'text-[#b87a28] fill-[#b87a28]'
                                            : 'text-[#d3c4a7]'
                                        }`}
                                      />
                                    </button>
                                  );
                                })}
                                <span className="ml-1.5 tabular-nums text-xs font-semibold text-[#23324f]">
                                  {inlineRating}.0
                                </span>
                              </div>

                              <textarea
                                rows={3}
                                maxLength={400}
                                value={inlineComment}
                                onChange={(e) => setInlineComment(e.target.value)}
                                placeholder="리뷰 내용을 수정해 주세요. (2~400자)"
                                className="w-full p-2.5 rounded-lg bg-[#f3ecdd] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                              />

                              {inlineError && (
                                <p className="text-xs text-[#b84f27]">
                                  {inlineError}
                                </p>
                              )}

                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={isSavingInline}
                                  onClick={() => {
                                    setEditingReviewId(null);
                                    setInlineError(null);
                                  }}
                                  className="px-3 py-1.5 rounded-lg border border-[#c4b393] text-xs font-medium text-[#4a5a78] hover:text-[#23324f] cursor-pointer disabled:opacity-40"
                                >
                                  취소
                                </button>
                                <button
                                  type="submit"
                                  disabled={isSavingInline}
                                  className="px-3.5 py-1.5 rounded-lg bg-[#435a86] hover:bg-[#33476d] text-[#fcf9f2] text-xs font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  {isSavingInline ? '저장 중...' : '수정 저장'}
                                </button>
                              </div>
                            </form>
                          ) : (
                            <p className="text-sm text-[#23324f] leading-relaxed">
                              {rev.comment}
                            </p>
                          )}
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
