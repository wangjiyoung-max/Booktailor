import {Check, Star} from 'lucide-react';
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
  return (
    <article className="group bg-[#ffffff] border border-[#e7e1d8] rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(36,33,31,0.06)]">
      {/* Uniform 3:4 Book Cover Photography */}
      <button
        type="button"
        onClick={() => onSelectBook(book)}
        className="w-full aspect-[3/4] bg-[#f1ede6] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#b54949]"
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
      <div className="p-5 flex flex-col flex-grow">
        {/* Clean Unboxed Metadata */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#6f6861] mb-1.5">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            <span>{book.category}</span>
            <span aria-hidden="true">·</span>
            <span>{book.publisher}</span>
          </div>
          {averageRating !== null && reviewCount > 0 && (
            <span className="tabular-nums inline-flex items-center gap-1 text-[#5c5651] shrink-0">
              <Star className="w-3 h-3 text-[#c88a2b] fill-[#c88a2b]" />
              <span>{averageRating.toFixed(1)}</span>
              <span className="text-[#8a8279]">({reviewCount})</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelectBook(book)}
          className="text-left cursor-pointer focus-visible:outline-none focus-visible:underline"
        >
          <h3 className="text-base font-semibold text-[#24211f] group-hover:text-[#b54949] transition-colors line-clamp-1 mb-1">
            {book.title}
          </h3>
        </button>

        <p className="text-[13px] text-[#5c5651] mb-2.5">{book.author} 지음</p>

        <p className="text-[13px] text-[#665f58] leading-relaxed line-clamp-2 mb-5">
          {book.curatorNote}
        </p>

        {/* Footer: Price & Add to Cart ONLY (정책 반영: 홈 카드 찜하기 버튼 제외) */}
        <div className="mt-auto pt-3.5 border-t border-[#f0ebe3] flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="tabular-nums text-[15px] font-bold text-[#1e1b19]">
              {formatKRW(book.price)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onAddToCart(book.id)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[40px] rounded-lg text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949] ${
              justAdded
                ? 'bg-[#2c5e43] border border-[#2c5e43] text-white'
                : 'bg-transparent border border-[#b54949] text-[#b54949] hover:bg-[#b54949] hover:text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                <span>담김</span>
              </>
            ) : (
              <span>
                {inCartQuantity > 0 ? `장바구니 (${inCartQuantity})` : '장바구니'}
              </span>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
