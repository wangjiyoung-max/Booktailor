import {useMemo, useState} from 'react';
import {Search} from 'lucide-react';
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

interface CurationViewProps {
  onSelectBook: (book: Book) => void;
  onAddToCart: (bookId: string) => void;
  cartMap: Record<string, number>;
  justAddedId: string | null;
  reviewStats?: Record<string, {avg: number; count: number}>;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc';
const CATEGORIES: ('전체' | BookCategory)[] = ['전체', ...BOOK_CATEGORIES];

export function CurationView({
  onSelectBook,
  onAddToCart,
  cartMap,
  justAddedId,
  reviewStats = {},
}: CurationViewProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'전체' | BookCategory>('전체');
  const [selectedMood, setSelectedMood] = useState<MoodId>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredBooks = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const list = BOOKS.filter((book) => {
      const matchesCat =
        selectedCategory === '전체' || book.category === selectedCategory;
      const matchesMood =
        selectedMood === 'all' || book.moods.includes(selectedMood);
      const matchesQuery =
        !normalized ||
        book.title.toLowerCase().includes(normalized) ||
        book.author.toLowerCase().includes(normalized) ||
        book.curatorNote.toLowerCase().includes(normalized);
      return matchesCat && matchesMood && matchesQuery;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => a.featuredRank - b.featuredRank);
  }, [query, selectedCategory, selectedMood, sortBy]);

  return (
    <div className="max-w-[1200px] mx-auto px-5 md:px-10 py-10 md:py-14 space-y-14">
      {/* Editorial Curation Letters */}
      <section aria-labelledby="curation-letters-heading">
        <div className="mb-6">
          <p className="text-xs font-medium text-[#7c3535] mb-1.5">
            북테이어 에디토리얼
          </p>
          <h1
            id="curation-letters-heading"
            className="font-serif-kr text-2xl sm:text-3xl font-bold text-[#1e1b19]"
          >
            큐레이터의 테마 서가
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CURATION_COLLECTIONS.map((col) => (
            <div
              key={col.id}
              className="bg-white border border-[#e7e1d8] rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <h2 className="font-serif-kr text-xl font-bold text-[#1e1b19] text-balance">
                  {col.title}
                </h2>
                <p className="mt-1.5 text-sm font-medium text-[#7c3535]">
                  {col.subtitle}
                </p>
                <p className="mt-4 text-sm text-[#4a443e] leading-relaxed">
                  {col.curatorLetter}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#f0ebe3] flex items-center justify-between gap-4">
                <span className="tabular-nums text-xs text-[#6f6861]">
                  수록 도서 {col.bookIds.length}권
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMood(col.moodId);
                    setSelectedCategory('전체');
                  }}
                  className="text-sm font-semibold text-[#b54949] hover:underline cursor-pointer"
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
            className="font-serif-kr text-xl sm:text-2xl font-bold text-[#1e1b19]"
          >
            전체 큐레이션 도서 ({filteredBooks.length})
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-[#7b736b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="책 제목, 저자 검색"
                aria-label="큐레이션 도서 검색"
                className="w-full sm:w-56 h-10 pl-9 pr-3 rounded-lg bg-white border border-[#e0d9ce] text-sm text-[#24211f] placeholder:text-[#8e867e] focus:outline-none focus:border-[#b54949]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="도서 정렬 기준"
              className="h-10 px-3 rounded-lg bg-white border border-[#e0d9ce] text-sm text-[#24211f] focus:outline-none focus:border-[#b54949] cursor-pointer"
            >
              <option value="featured">큐레이션 추천순</option>
              <option value="price-asc">낮은 가격순</option>
              <option value="price-desc">높은 가격순</option>
            </select>
          </div>
        </div>

        {/* Category + Mood Filters */}
        <div className="flex flex-col gap-3 pb-6 mb-8 border-b border-[#e7e1d8]">
          <div className="flex items-center gap-1 p-1 bg-[#f1ede6] rounded-lg overflow-x-auto max-w-full w-fit">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-[#24211f] shadow-xs'
                    : 'text-[#5c5651] hover:text-[#24211f]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {MOOD_OPTIONS.map((mood) => (
              <button
                key={mood.id}
                type="button"
                onClick={() => setSelectedMood(mood.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedMood === mood.id
                    ? 'bg-[#b54949] text-white'
                    : 'bg-white border border-[#e7e1d8] text-[#5c5651] hover:border-[#b54949]'
                }`}
              >
                {mood.label}
              </button>
            ))}
          </div>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="bg-white border border-[#e7e1d8] rounded-2xl p-12 text-center">
            <p className="text-base font-medium text-[#24211f]">
              조건에 맞는 도서가 아직 없습니다.
            </p>
            <p className="mt-1.5 text-sm text-[#5c5651]">
              검색어나 필터를 초기화해 다른 큐레이션 도서를 만나보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('전체');
                setSelectedMood('all');
              }}
              className="mt-5 px-5 py-2.5 rounded-lg bg-[#b54949] text-white text-sm font-semibold cursor-pointer"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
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
