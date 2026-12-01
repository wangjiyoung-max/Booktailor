import {useEffect, useMemo, useState} from 'react';
import {
  Bookmark,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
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
import {formatLocalDateKey, parseFinishedDateKey} from '../lib/date';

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
  onSubmitReview: (bookId: string, rating: number, comment: string) => Promise<void>;
  onDeleteReview: (bookId: string) => Promise<void>;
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
  onSubmitReview,
  onDeleteReview,
  isLiked,
  likeCount,
  onToggleLike,
}: BookDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [activePreviewTab, setActivePreviewTab] = useState<
    'synopsis' | 'excerpt' | 'toc'
  >('synopsis');
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Review composer state
  const existingUserReview = useMemo(() => {
    if (!userProfile || !book) return null;
    return reviews.find((r) => r.uid === userProfile.uid) ?? null;
  }, [reviews, userProfile, book]);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [guestStatusResetTick, setGuestStatusResetTick] = useState(0);
  const reviewMotion = useLoadingSuccess();
  const resetReviewMotion = reviewMotion.reset;

  useEffect(() => {
    setQuantity(1);
    setActivePreviewTab('synopsis');
    setAddedFeedback(false);
    setReviewError(null);
    resetReviewMotion();
  }, [book?.id, resetReviewMotion]);

  useEffect(() => {
    if (existingUserReview) {
      setRating(existingUserReview.rating);
      setComment(existingUserReview.comment);
    } else {
      setRating(5);
      setComment('');
    }
  }, [existingUserReview, book?.id]);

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
    setTimeout(() => setAddedFeedback(false), 1600);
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
          await onSubmitReview(book.id, rating, comment.trim());
        },
        {minLoadMs: 650, doneHoldMs: 1550},
      );
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : '리뷰 저장 중 오류가 발생했습니다.',
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1a1715]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-book-title"
      onClick={onClose}
    >
      <div
        className="bg-[#fcfbfa] border border-[#e7e1d8] rounded-2xl w-full max-w-4xl max-h-[92dvh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 bg-[#fcfbfa]/95 backdrop-blur-sm border-b border-[#e7e1d8]">
          <div className="flex items-center gap-2 text-xs text-[#6f6861] min-w-0 truncate">
            <span className="truncate">{book.category}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{book.publisher}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums shrink-0">{book.publishedYear}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="도서 상세 닫기"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#5c5651] hover:text-[#24211f] hover:bg-[#f4efe9] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949]"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="p-4 sm:p-8 lg:p-10 space-y-8 sm:space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
            {/* Left: Cover & Publishing Specs */}
            <div className="md:col-span-5">
              <div className="w-48 sm:w-56 md:w-full mx-auto aspect-[3/4] rounded-xl overflow-hidden border border-[#e7e1d8] bg-[#f1ede6]">
                <BookImage
                  src={book.coverImage}
                  alt={`${book.title} 표지`}
                  title={book.title}
                  tone={book.coverTone}
                  className="w-full h-full object-cover"
                />
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-2 py-3.5 px-4 rounded-xl bg-[#f4efe9]/70 border border-[#e7e1d8] text-center">
                <div>
                  <dt className="text-[11px] text-[#6f6861]">분량</dt>
                  <dd className="tabular-nums text-xs font-semibold text-[#24211f] mt-0.5">
                    {book.pages}쪽
                  </dd>
                </div>
                <div className="border-x border-[#e1d9cd]">
                  <dt className="text-[11px] text-[#6f6861]">제본</dt>
                  <dd className="text-xs font-semibold text-[#24211f] mt-0.5">
                    {book.binding}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#6f6861]">출판사</dt>
                  <dd className="text-xs font-semibold text-[#24211f] mt-0.5 truncate px-1">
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
                  className="font-serif-kr text-2xl sm:text-3xl font-bold text-[#1e1b19] text-balance"
                >
                  {book.title}
                </h2>
                {averageRating !== null ? (
                  <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#24211f]">
                    <Star className="w-4 h-4 text-[#c88a2b] fill-[#c88a2b]" />
                    <span className="tabular-nums">{averageRating.toFixed(1)}</span>
                    <span className="tabular-nums text-xs font-normal text-[#6f6861]">
                      ({reviews.length}개의 리뷰)
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-[#8a8279]">아직 리뷰가 없습니다</span>
                )}
              </div>

              <p className="mt-1.5 text-sm text-[#5c5651]">{book.author} 지음</p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-2.5">
                  <span className="tabular-nums text-2xl font-bold text-[#1e1b19]">
                    {formatKRW(book.price)}
                  </span>
                  <span className="tabular-nums text-sm text-[#8a8279] line-through">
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
              <div className="mt-5 p-4 rounded-xl bg-[#f4efe9] border border-[#e7e1d8]">
                <p className="text-xs font-semibold text-[#7c3535] mb-1">
                  북테이어 큐레이터 노트
                </p>
                <p className="text-sm text-[#3d3834] leading-relaxed">
                  {book.curatorNote}
                </p>
              </div>

              {/* Editorial Reading Tabs */}
              <div className="mt-6">
                <div className="flex items-center gap-1 p-1 bg-[#f1ede6] rounded-lg w-full sm:w-fit max-w-full overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setActivePreviewTab('synopsis')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      activePreviewTab === 'synopsis'
                        ? 'bg-white text-[#24211f] shadow-xs'
                        : 'text-[#5c5651] hover:text-[#24211f]'
                    }`}
                  >
                    책 소개
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePreviewTab('excerpt')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      activePreviewTab === 'excerpt'
                        ? 'bg-white text-[#24211f] shadow-xs'
                        : 'text-[#5c5651] hover:text-[#24211f]'
                    }`}
                  >
                    본문 한 문장
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePreviewTab('toc')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      activePreviewTab === 'toc'
                        ? 'bg-white text-[#24211f] shadow-xs'
                        : 'text-[#5c5651] hover:text-[#24211f]'
                    }`}
                  >
                    목차 미리보기
                  </button>
                </div>

                <div className="mt-4 min-h-[96px] text-sm text-[#433d38] leading-relaxed">
                  {activePreviewTab === 'synopsis' && <p>{book.synopsis}</p>}
                  {activePreviewTab === 'excerpt' && (
                    <blockquote className="font-serif-kr italic text-[15px] text-[#24211f] p-4 rounded-xl bg-white border border-[#e7e1d8] leading-relaxed">
                      “{book.excerpt}”
                    </blockquote>
                  )}
                  {activePreviewTab === 'toc' && (
                    <ul className="space-y-1.5 text-sm text-[#433d38]">
                      {book.toc.map((chapter, idx) => (
                        <li
                          key={chapter}
                          className="flex items-center gap-2.5 py-1 border-b border-[#f0ebe3] last:border-none"
                        >
                          <span className="tabular-nums text-xs text-[#8a8279] w-5">
                            0{idx + 1}
                          </span>
                          <span>{chapter}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Purchase Controls */}
              <div className="mt-6 pt-5 border-t border-[#e7e1d8] flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center border border-[#d8d0c5] rounded-lg bg-white h-11">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="수량 줄이기"
                    className="w-10 h-full flex items-center justify-center text-[#5c5651] hover:text-[#24211f] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="tabular-nums w-9 text-center text-sm font-semibold text-[#24211f]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="수량 늘리기"
                    className="w-10 h-full flex items-center justify-center text-[#5c5651] hover:text-[#24211f] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className={`flex-1 min-w-[160px] h-11 px-5 rounded-lg inline-flex items-center justify-center gap-2 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949] focus-visible:ring-offset-2 ${
                    addedFeedback
                      ? 'bg-[#2c5e43] text-white'
                      : 'bg-[#b54949] hover:bg-[#993939] text-white'
                  }`}
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>장바구니에 담겼습니다</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>
                        장바구니 담기 · {formatKRW(book.price * quantity)}
                      </span>
                    </>
                  )}
                </button>
              </div>

              {/* My Bookshelf & Reading Status Controls */}
              <div className="mt-4 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label
                    htmlFor="pdp-reading-status"
                    className="text-xs font-medium text-[#6f6861] inline-flex items-center gap-1"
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
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5c5651]">
                    <label
                      htmlFor="pdp-finished-date"
                      className="font-medium text-[#6f6861]"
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
                      className="tabular-nums h-8 px-2.5 rounded-lg bg-white border border-[#d8d0c5] text-xs text-[#24211f] focus:outline-none focus:border-[#b54949]"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Book Reviews & Rating Section */}
          <section
            aria-labelledby="pdp-reviews-heading"
            className="pt-8 border-t border-[#e7e1d8]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <h3
                  id="pdp-reviews-heading"
                  className="font-serif-kr text-lg sm:text-xl font-bold text-[#1e1b19]"
                >
                  독자 별점 및 한 줄 리뷰
                </h3>
                <p className="text-xs text-[#6f6861] mt-0.5">
                  {averageRating !== null
                    ? `평균 평점 ${averageRating.toFixed(1)} / 5.0 · 총 ${reviews.length}개의 리뷰`
                    : '이 책의 첫 번째 독자 리뷰를 남겨보세요.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-start">
              {/* Left: Review Submission Form */}
              <div className="md:col-span-5 bg-white border border-[#e7e1d8] rounded-xl p-5">
                {userProfile ? (
                  <form onSubmit={handleReviewSubmit} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#24211f]">
                        {existingUserReview ? '내 리뷰 수정하기' : '별점 남기기'}
                      </span>
                      <span className="text-xs text-[#6f6861]">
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
                            className="p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949] rounded"
                          >
                            <Star
                              className={`w-6 h-6 transition-colors ${
                                active
                                  ? 'text-[#c88a2b] fill-[#c88a2b]'
                                  : 'text-[#d8d0c5]'
                              }`}
                            />
                          </button>
                        );
                      })}
                      <span className="ml-2 tabular-nums text-sm font-semibold text-[#24211f]">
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
                        className="w-full p-3 rounded-lg bg-[#fcfbfa] border border-[#e0d9ce] text-sm text-[#24211f] placeholder:text-[#9c9288] focus:outline-none focus:border-[#b54949]"
                      />
                    </div>

                    {reviewError && (
                      <p className="text-xs text-[#9b2c2c]">{reviewError}</p>
                    )}

                    <div className="flex items-center gap-2">
                      <LoadingSuccessButton
                        phase={reviewMotion.phase}
                        idleLabel={existingUserReview ? '리뷰 수정' : '리뷰 등록'}
                        doneLabel={existingUserReview ? '수정 완료' : '등록 완료'}
                        loadingAriaLabel="리뷰 저장 중"
                        variant="dark"
                        height={40}
                        fullWidth
                        className="flex-1"
                      />
                      {existingUserReview && (
                        <button
                          type="button"
                          disabled={reviewMotion.phase !== 'idle'}
                          onClick={() => void onDeleteReview(book.id)}
                          aria-label="내 리뷰 삭제"
                          className="w-10 h-10 flex items-center justify-center rounded-full border border-[#d8d0c5] text-[#6f6861] hover:text-[#b54949] hover:border-[#b54949] cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </form>
                ) : (
                  <div className="py-4 text-center space-y-3">
                    <p className="text-sm font-medium text-[#24211f]">
                      이 책에 대한 별점과 리뷰를 남겨보세요
                    </p>
                    <p className="text-xs text-[#5c5651]">
                      로그인 후 1~5점 별점과 짧은 서평을 작성할 수 있습니다.
                    </p>
                    <button
                      type="button"
                      onClick={onRequestAuth}
                      className="px-4 py-2.5 rounded-lg bg-[#b54949] hover:bg-[#993939] text-white text-xs font-semibold cursor-pointer"
                    >
                      로그인하고 리뷰 쓰기
                    </button>
                  </div>
                )}
              </div>

              {/* Right: Recent Reviews List */}
              <div className="md:col-span-7 space-y-3">
                {reviews.length === 0 ? (
                  <div className="bg-white border border-[#e7e1d8] rounded-xl p-6 text-sm text-[#5c5651]">
                    아직 등록된 독자 리뷰가 없습니다. 첫 번째 문장을 남겨주세요.
                  </div>
                ) : (
                  reviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="bg-white border border-[#e7e1d8] rounded-xl p-4"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#24211f]">
                            {rev.authorName}
                          </span>
                          <span aria-hidden="true" className="text-[#c5bdb3]">
                            ·
                          </span>
                          <span className="tabular-nums text-xs text-[#6f6861]">
                            {rev.updatedAtLabel}
                          </span>
                        </div>
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={`평점 ${rev.rating}점`}
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-3.5 h-3.5 ${
                                n <= rev.rating
                                  ? 'text-[#c88a2b] fill-[#c88a2b]'
                                  : 'text-[#e2dbd0]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-[#3d3834] leading-relaxed">
                        {rev.comment}
                      </p>
                    </article>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
