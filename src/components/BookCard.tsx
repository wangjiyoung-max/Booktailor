import {Star} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {formatKRW, type Book} from '../data/books';
import {BookImage} from './BookImage';

interface BookCardProps {
  book: Book;
  onSelectBook: (book: Book) => void;
  onAddToCart: (bookId: string) => void;
  inCartQuantity: number;
  justAdded?: boolean;
  averageRating?: number | null;
  reviewCount?: number;
}

export function BookCard({
  book,
  onSelectBook,
  onAddToCart,
  inCartQuantity,
  justAdded = false,
  averageRating = null,
  reviewCount = 0,
}: BookCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <article className="group bg-[#fcf9f2] border border-[#c4b393] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(35,50,79,0.08)]">
      {/* Uniform 3:4 Book Cover Photography */}
      <button
        type="button"
        onClick={() => onSelectBook(book)}
        className="w-full aspect-[3/4] bg-[#e2d5bb] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d66f45]"
        aria-label={`${book.title} 상세 정보 보기`}
      >
        <BookImage
          src={book.coverImage}
          alt={`${book.title} - ${book.author} 도서 표지`}
          title={book.title}
          tone={book.coverTone}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </button>

      {/* Book Info Body */}
      <div className="p-3.5 sm:p-5 flex flex-col flex-grow">
        {/* Clean Unboxed Metadata */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#4a5a78] mb-1 sm:mb-1.5">
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 truncate">
            <span className="truncate font-semibold text-[#b84f27]">{book.category}</span>
            <span aria-hidden="true" className="hidden sm:inline text-[#667591]">
              ·
            </span>
            <span className="hidden sm:inline truncate">{book.publisher}</span>
          </div>
          {averageRating !== null && reviewCount > 0 && (
            <span className="tabular-nums inline-flex items-center gap-0.5 sm:gap-1 text-[#23324f] shrink-0">
              <Star className="w-3 h-3 text-[#b87a28] fill-[#b87a28]" />
              <span>{averageRating.toFixed(1)}</span>
              <span className="text-[#667591]">({reviewCount})</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectBook(book)}
          className="text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
        >
          <h3 className="text-[14px] sm:text-base font-semibold text-[#23324f] group-hover:text-[#b84f27] transition-colors line-clamp-1 mb-0.5 sm:mb-1">
            {book.title}
          </h3>
        </button>

        <p className="text-[12px] sm:text-[13px] text-[#4a5a78] mb-2 sm:mb-2.5 truncate">
          {book.author} 지음
        </p>

        <p className="text-[12px] sm:text-[13px] text-[#4a5a78] leading-relaxed line-clamp-2 mb-3.5 sm:mb-5">
          {book.curatorNote}
        </p>

        {/* Footer: Price & Add to Cart ONLY (정책 반영: 홈 카드 찜하기 버튼 제외) */}
        <div className="mt-auto pt-3 sm:pt-3.5 border-t border-[#d3c4a7] flex flex-col items-stretch sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
          <div className="flex flex-col">
            <span className="tabular-nums text-[14px] sm:text-[15px] font-bold text-[#23324f]">
              {formatKRW(book.price)}
            </span>
          </div>

          <motion.button
            type="button"
            layout
            onClick={() => onAddToCart(book.id)}
            whileTap={reduceMotion ? undefined : {scale: 0.93}}
            animate={
              reduceMotion
                ? undefined
                : justAdded
                  ? {scale: [0.92, 1]}
                  : {scale: 1}
            }
            transition={{
              scale: {type: 'spring', stiffness: 520, damping: 14, mass: 0.65},
              layout: {type: 'spring', stiffness: 460, damping: 32},
            }}
            className={`w-full sm:w-auto sm:min-w-[88px] inline-flex items-center justify-center overflow-hidden px-3 sm:px-3.5 min-h-[38px] sm:min-h-[40px] rounded-lg text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] ${
              justAdded
                ? 'bg-[#2c5e43] border border-[#2c5e43] text-[#fcf9f2] shadow-[0_3px_10px_rgba(44,94,67,0.22)]'
                : 'bg-transparent border border-[#d66f45] text-[#b84f27] hover:bg-[#d66f45] hover:text-[#fcf9f2]'
            }`}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {justAdded ? (
                <motion.span
                  key="added"
                  initial={
                    reduceMotion
                      ? {opacity: 0}
                      : {opacity: 0, y: 10, scale: 0.84}
                  }
                  animate={{opacity: 1, y: 0, scale: 1}}
                  exit={
                    reduceMotion
                      ? {opacity: 0}
                      : {opacity: 0, y: -10, scale: 0.88}
                  }
                  transition={{type: 'spring', stiffness: 520, damping: 24}}
                  className="inline-flex items-center gap-1.5"
                >
                  <motion.svg
                    viewBox="0 0 16 16"
                    className="w-3.5 h-3.5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <motion.path
                      d="M3.2 8.5 6.4 11.6 12.8 4.8"
                      initial={reduceMotion ? {pathLength: 1} : {pathLength: 0}}
                      animate={{pathLength: 1}}
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 26,
                        delay: 0.04,
                      }}
                    />
                  </motion.svg>
                  <span>담김</span>
                </motion.span>
              ) : (
                <motion.span
                  key={`idle-${inCartQuantity}`}
                  initial={
                    reduceMotion
                      ? {opacity: 0}
                      : {opacity: 0, y: 10, scale: 0.92}
                  }
                  animate={{opacity: 1, y: 0, scale: 1}}
                  exit={
                    reduceMotion
                      ? {opacity: 0}
                      : {opacity: 0, y: -10, scale: 0.92}
                  }
                  transition={{type: 'spring', stiffness: 460, damping: 26}}
                  className="tabular-nums"
                >
                  {inCartQuantity > 0
                    ? `장바구니 (${inCartQuantity})`
                    : '장바구니'}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </article>
  );
}
