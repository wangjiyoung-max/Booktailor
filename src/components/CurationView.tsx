import {useMemo, useState} from 'react';
import {
  BOOK_CATEGORIES,
  BOOKS,
  CURATION_COLLECTIONS,
  MOOD_OPTIONS,
  type Book,
  type BookCategory,
  type MoodId,
} from '../data/books';
import {BookCard} from './BookCard';
import {
  SpringCategoryBar,
  type SpringCategoryItem,
} from './SpringCategoryBar';

interface CurationViewProps {
  onSelectBook: (book: Book) => void;
  onAddToCart: (bookId: string) => void;
  cartMap: Record<string, number>;
  justAddedId: string | null;
  reviewStats?: Record<string, {avg: number; count: number}>;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc';
const CATEGORIES: ('전체' | BookCategory)[] = ['전체', ...BOOK_CATEGORIES];
const CATEGORY_ITEMS: SpringCategoryItem<'전체' | BookCategory>[] =
  CATEGORIES.map((cat) => ({
    id: cat,
    label: cat,
  }));

export function CurationView({
  onSelectBook,
  onAddToCart,
  cartMap,
  justAddedId,
  reviewStats = {},
}: CurationViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'전체' | BookCategory>('전체');
  const [selectedMood, setSelectedMood] = useState<MoodId>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredBooks = useMemo(() => {
    const list = BOOKS.filter((book) => {
      const matchesCat =
        selectedCategory === '전체' || book.category === selectedCategory;
      const matchesMood =
        selectedMood === 'all' || book.moods.includes(selectedMood);
      return matchesCat && matchesMood;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => a.featuredRank - b.featuredRank);
  }, [selectedCategory, selectedMood, sortBy]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 md:py-14 space-y-10 md:space-y-14">
      {/* Editorial Curation Letters */}
      <section aria-labelledby="curation-letters-heading">
        <div className="mb-6">
          <p className="inline-block px-2 py-0.5 rounded bg-[#435a86]/12 text-xs font-semibold text-[#435a86] mb-1.5">
            북테이어 에디토리얼
          </p>
          <h1
            id="curation-letters-heading"
            className="font-serif-kr text-2xl sm:text-3xl font-bold text-[#23324f]"
          >
            큐레이터의 테마 서가
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CURATION_COLLECTIONS.map((col) => (
            <div
              key={col.id}
              className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <h2 className="font-serif-kr text-xl font-bold text-[#23324f] text-balance">
                  {col.title}
                </h2>
                <p className="mt-1.5 text-sm font-medium text-[#b84f27]">
                  {col.subtitle}
                </p>
                <p className="mt-4 text-sm text-[#4a5a78] leading-relaxed">
                  {col.curatorLetter}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#d3c4a7] flex items-center justify-between gap-4">
                <span className="tabular-nums text-xs text-[#667591]">
                  수록 도서 {col.bookIds.length}권
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMood(col.moodId);
                    setSelectedCategory('전체');
                  }}
                  className="text-sm font-semibold text-[#b84f27] hover:underline cursor-pointer"
                >
                  이 무드 도서만 모아보기 →
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Filter & Browse Catalog */}
      <section aria-labelledby="catalog-browse-heading">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h2
            id="catalog-browse-heading"
            className="font-serif-kr text-xl sm:text-2xl font-bold text-[#23324f]"
          >
            전체 큐레이션 도서 ({filteredBooks.length})
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="도서 정렬 기준"
              className="h-10 px-3 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] focus:outline-none focus:border-[#d66f45] cursor-pointer"
            >
              <option value="featured">큐레이션 추천순</option>
              <option value="price-asc">낮은 가격순</option>
              <option value="price-desc">높은 가격순</option>
            </select>
          </div>
        </div>

        {/* Category + Mood Filters */}
        <div className="flex flex-col gap-3 pb-6 mb-7 md:mb-8 border-b border-[#c4b393]">
          <SpringCategoryBar
            ariaLabel="큐레이션 도서 분야 선택"
            items={CATEGORY_ITEMS}
            value={selectedCategory}
            onChange={(nextCat) => setSelectedCategory(nextCat)}
          />

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {MOOD_OPTIONS.map((mood) => (
              <button
                key={mood.id}
                type="button"
                onClick={() => setSelectedMood(mood.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedMood === mood.id
                    ? 'bg-[#d66f45] border border-[#d66f45] text-[#fcf9f2] font-semibold'
                    : 'bg-[#dce3ef]/75 border border-[#9aa9c7] text-[#23324f] hover:border-[#d66f45] hover:text-[#b84f27]'
                }`}
              >
                {mood.label}
              </button>
            ))}
          </div>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-12 text-center">
            <p className="text-base font-medium text-[#23324f]">
              조건에 맞는 도서가 아직 없습니다.
            </p>
            <p className="mt-1.5 text-sm text-[#4a5a78]">
              필터를 초기화해 다른 큐레이션 도서를 만나보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('전체');
                setSelectedMood('all');
              }}
              className="mt-5 px-5 py-2.5 rounded-lg bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-sm font-semibold cursor-pointer transition-colors"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-7">
            {filteredBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onSelectBook={onSelectBook}
                onAddToCart={onAddToCart}
                inCartQuantity={cartMap[book.id] ?? 0}
                justAdded={justAddedId === book.id}
                averageRating={reviewStats[book.id]?.avg ?? null}
                reviewCount={reviewStats[book.id]?.count ?? 0}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
