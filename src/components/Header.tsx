import {useEffect, useState} from 'react';
import {ShoppingBag} from 'lucide-react';
import {motion, useReducedMotion} from 'motion/react';
import {
  BOOKS,
  formatKRW,
  type Book,
  type NavTab,
  type UserProfile,
} from '../data/books';
import {BookImage} from './BookImage';
import {BottomBar} from './BottomBar';
import CommandButton from './CommandButton';

interface HeaderProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onOpenSearch: (initialQuery?: string) => void;
  onSelectBook: (book: Book) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  cartCount: number;
  userProfile: UserProfile | null;
}

export function Header({
  activeTab,
  onNavigate,
  onOpenSearch,
  onSelectBook,
  onOpenCart,
  onOpenAuth,
  cartCount,
  userProfile,
}: HeaderProps) {
  const reduceMotion = useReducedMotion();
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1024,
  );

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isSmallScreen = viewportWidth < 640;
  const searchOpenWidth = isSmallScreen
    ? Math.max(220, viewportWidth - 32)
    : 248;

  return (
    <header className="sticky top-0 z-40 bg-[#f3ecdd]/95 backdrop-blur-sm border-b border-[#c4b393]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-2 md:py-0 md:h-[76px] flex flex-wrap md:flex-nowrap items-center justify-between gap-y-2 gap-x-3">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className={`order-1 font-serif-kr text-lg sm:text-xl md:text-[22px] font-bold tracking-[0.08em] sm:tracking-[0.12em] text-[#b84f27] uppercase whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] focus-visible:ring-offset-2 rounded-sm ${
            isSmallScreen && isSearchExpanded ? 'hidden' : ''
          }`}
        >
          Booktailor
        </button>

        {/* Zone 2: Spring Capsule Navigation Bar */}
        <div className="order-3 md:order-2 w-full md:w-auto flex justify-center">
          <BottomBar activeTab={activeTab} onNavigate={onNavigate} />
        </div>

        {/* Zone 3: Command Search, Cart & Auth */}
        <div
          className={`order-2 md:order-3 flex items-center gap-1 sm:gap-2 shrink-0 ${
            isSmallScreen && isSearchExpanded ? 'w-full justify-end' : ''
          }`}
        >
          <CommandButton
            shortcut="mod+k"
            placeholder="도서명, 저자 검색..."
            width={searchOpenWidth}
            bounce={30}
            onOpenChange={setIsSearchExpanded}
            onSearch={(q) => onOpenSearch(q)}
            renderDropdown={(query, close) => {
              const trimmed = query.trim().toLowerCase();
              if (!trimmed) return null;

              const matches = BOOKS.filter(
                (b) =>
                  b.title.toLowerCase().includes(trimmed) ||
                  b.author.toLowerCase().includes(trimmed) ||
                  b.category.toLowerCase().includes(trimmed) ||
                  b.curatorNote.toLowerCase().includes(trimmed),
              );

              return (
                <div className="fixed left-4 right-4 top-[56px] sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[320px] rounded-2xl bg-[#fcf9f2] border border-[#c4b393] shadow-[0_16px_36px_rgba(35,50,79,0.14)] overflow-hidden z-50">
                  {matches.length === 0 ? (
                    <div className="px-4 py-5 text-center text-xs text-[#4a5a78]">
                      ‘{query.trim()}’에 해당하는 도서가 없습니다.
                    </div>
                  ) : (
                    <>
                      <div className="max-h-[272px] overflow-y-auto divide-y divide-[#d3c4a7]">
                        {matches.slice(0, 5).map((book) => (
                          <button
                            key={book.id}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              onSelectBook(book);
                              close();
                            }}
                            className="w-full px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[#e2d5bb]/85 transition-colors cursor-pointer"
                          >
                            <div className="w-9 aspect-[3/4] rounded overflow-hidden bg-[#e2d5bb] border border-[#c4b393] shrink-0">
                              <BookImage
                                src={book.coverImage}
                                alt={book.title}
                                title={book.title}
                                tone={book.coverTone}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] font-semibold text-[#23324f] truncate">
                                {book.title}
                              </p>
                              <p className="text-[11px] text-[#4a5a78] truncate">
                                {book.author} · {book.category}
                              </p>
                            </div>
                            <span className="tabular-nums text-xs font-semibold text-[#23324f] shrink-0">
                              {formatKRW(book.price)}
                            </span>
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          onOpenSearch(query.trim());
                          close();
                        }}
                        className="w-full px-3.5 py-2.5 text-center text-xs font-semibold text-[#b84f27] bg-[#f3ecdd] hover:bg-[#e2d5bb] border-t border-[#c4b393] transition-colors cursor-pointer"
                      >
                        전체 검색 결과 보기 ({matches.length}권) →
                      </button>
                    </>
                  )}
                </div>
              );
            }}
          >
            검색
          </CommandButton>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`장바구니 열기 (담긴 도서 ${cartCount}권)`}
            className={`relative h-10 px-2 sm:px-3 items-center gap-1.5 rounded-lg text-[#23324f] hover:text-[#b84f27] hover:bg-[#e2d5bb]/80 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] ${
              isSmallScreen && isSearchExpanded ? 'hidden' : 'flex'
            }`}
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
            <span className="hidden lg:inline text-sm font-medium">장바구니</span>
            <motion.span
              key={cartCount}
              initial={reduceMotion ? false : {scale: 0.65}}
              animate={{scale: 1}}
              transition={{type: 'spring', stiffness: 580, damping: 16, mass: 0.6}}
              className={`tabular-nums text-xs font-semibold min-w-[20px] h-5 px-1.5 inline-flex items-center justify-center rounded-full transition-colors ${
                cartCount > 0
                  ? 'bg-[#d66f45] text-[#fcf9f2]'
                  : 'bg-[#435a86]/18 text-[#23324f]'
              }`}
            >
              {cartCount}
            </motion.span>
          </button>

          {!userProfile && (
            <button
              type="button"
              onClick={onOpenAuth}
              className={`h-10 px-3 sm:px-3.5 items-center justify-center rounded-lg bg-[#435a86] hover:bg-[#33476d] text-[#fcf9f2] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isSmallScreen && isSearchExpanded ? 'hidden' : 'inline-flex'
              }`}
            >
              로그인
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
